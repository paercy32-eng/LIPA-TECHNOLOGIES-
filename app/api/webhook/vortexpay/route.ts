import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Signature verification function from Vortex Docs
function verifySignature(secret: string, header: string, rawBody: string) {
  try {
    const parts = Object.fromEntries(header.split(',').map((p) => p.split('=')));
    if (Math.abs(Date.now() / 1000 - Number(parts.t)) > 300) return false; // 5 min tolerance
    const expected = crypto.createHmac('sha256', secret).update(parts.t + '.' + rawBody).digest('hex');
    const a = Buffer.from(expected), b = Buffer.from(parts.v1 || '');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch (e) {
    return false;
  }
}

export async function POST(req: Request) {
  try {
    // 1. Get raw body for signature verification
    const rawBody = await req.text();
    const signature = req.headers.get("x-vortex-signature") || "";
    const secret = process.env.VORTEX_PAY_WEBHOOK_SECRET || "";

    if (!verifySignature(secret, signature, rawBody)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const body = JSON.parse(rawBody);
    
    // Only process successful collections
    if (body.event !== "collection.successful") {
      return NextResponse.json({ received: true });
    }

    const reference = body.data.reference; // Our UUID
    const tx = body.data; // Vortex transaction details

    // 2. Find the transaction in our DB
    const { data: transaction } = await supabase.from("transactions").select("*").eq("id", reference).single();
    if (!transaction) return NextResponse.json({ received: true });

    // --- THE LOCK (Prevent double crediting) ---
    const { data: updatedTx } = await supabase
      .from("transactions")
      .update({ status: "COMPLETED" })
      .eq("id", reference)
      .eq("status", "PENDING") 
      .select();

    if (!updatedTx || updatedTx.length === 0) {
      // The status route already credited this!
      return NextResponse.json({ received: true });
    }

    // 3. Credit Balance
    const { data: bal } = await supabase.from("balances").select("available").eq("user_id", transaction.user_id).single();
    if (bal) {
      await supabase.from("balances").update({ 
        available: Number(bal.available) + Number(transaction.amount) 
      }).eq("user_id", transaction.user_id);
    }

    // 4. Referral Commissions (First Deposit Only)
    const { count: depCount } = await supabase
      .from("transactions")
      .select("*", { count: 'exact', head: true })
      .eq("user_id", transaction.user_id)
      .eq("type", "DEPOSIT")
      .eq("status", "COMPLETED");

    if (depCount === 1) {
      const { data: buyerProfile } = await supabase.from("profiles").select("referred_by").eq("id", transaction.user_id).single();
      let refId = buyerProfile?.referred_by;
      const rates = [0.20, 0.02, 0.01];

      for (let level = 1; level <= 3; level++) {
        if (!refId) break;
        const comm = Number(transaction.amount) * rates[level - 1];
        
        const { data: refBal } = await supabase.from("balances").select("available, total_commission").eq("user_id", refId).single();
        if (refBal) {
          await supabase.from("balances").update({ 
            available: Number(refBal.available) + comm,
            total_commission: Number(refBal.total_commission) + comm 
          }).eq("user_id", refId);
          
          await supabase.from("transactions").insert({ user_id: refId, type: "COMMISSION", amount: comm, status: "COMPLETED" });
          await supabase.from("referrals").upsert({ referrer_id: refId, referee_id: transaction.user_id, level, commission_earned: comm }, { onConflict: 'referrer_id,referee_id' });
        }
        
        const { data: next } = await supabase.from("profiles").select("referred_by").eq("id", refId).single();
        refId = next?.referred_by;
      }
    }

    return NextResponse.json({ received: true });

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}