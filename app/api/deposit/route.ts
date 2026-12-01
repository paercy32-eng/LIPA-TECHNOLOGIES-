import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "crypto";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const supabase = createClient(supabaseUrl, supabaseServiceKey);

export async function POST(req: Request) {
  try {
    const { amount, phone, userId } = await req.json();

    // MINIMUM SET TO 500 FOR TESTING
    if (!amount || amount < 500) {
      return NextResponse.json({ error: "Minimum deposit is 500 UGX" }, { status: 400 });
    }

    // Vortex Pay Fee is 4.5%. 
    // To pass the fee to the customer, we divide the desired amount by 0.955
    // Example: User wants to deposit 500. 500 / 0.955 = 523.5. We round up to 524.
    // Vortex prompts for 524, takes 4.5% (24), and we receive exactly 500 to credit.
    const totalToCharge = Math.ceil(Number(amount) / 0.955);

    // Format phone (Vortex accepts 077... or +25677...)
    let cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.startsWith('256')) cleanPhone = '0' + cleanPhone.substring(3);

    const reference = randomUUID(); // This is our database ID & Idempotency Key

    // 1. Create collection with Vortex Pay
    const response = await fetch("https://vortex-pay.onrender.com/v1/collections", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.VORTEX_PAY_API_KEY}`,
        "Idempotency-Key": reference,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        amount: totalToCharge,
        phone: cleanPhone,
        reference: reference,
        description: "Novida Deposit"
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json({ error: data.error?.message || "Vortex Pay error" }, { status: 400 });
    }

    // 2. Save to Database as PENDING (Saving the base amount, e.g., 500)
    const { error: dbError } = await supabase.from("transactions").insert({
      id: reference, 
      user_id: userId, 
      type: "DEPOSIT",
      amount: Number(amount), 
      status: "PENDING",
      tx_id: data.id, // Store Vortex collection ID (col_...)
      payment_phone: phone
    });

    if (dbError) throw new Error(dbError.message);

    return NextResponse.json({ success: true, reference });

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}