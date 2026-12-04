import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  name: z.string().min(2, "Please provide your name").max(100),
  email: z.string().email("Please enter a valid email address"),
  company: z.string().max(120).optional(),
  message: z.string().min(10, "Please share at least a short message (10+ characters)").max(4000),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid submission" },
        { status: 400 }
      );
    }

    const record = await prisma.contactSubmission.create({
      data: {
        name: parsed.data.name.trim(),
        email: parsed.data.email.toLowerCase().trim(),
        company: parsed.data.company?.trim() || null,
        message: parsed.data.message.trim(),
      },
    });

    return NextResponse.json(
      { ok: true, id: record.id, message: "Thank you! Our enterprise team will reply within 2 hours." },
      { status: 201 }
    );
  } catch (err) {
    console.error("Contact error:", err);
    return NextResponse.json({ error: "Unable to send message" }, { status: 500 });
  }
}
