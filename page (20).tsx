import { NextRequest, NextResponse } from "next/server";

export const runtime = "edge";

interface R2Bucket {
  put(key: string, value: ArrayBuffer, options?: { httpMetadata?: { contentType?: string } }): Promise<void>;
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;
    const folder = (formData.get("folder") as string) || "uploads";

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const r2 = (process.env as any).R2_BUCKET as R2Bucket | undefined;

    if (!r2) {
      return NextResponse.json(
        { error: "R2 bucket not configured. See wrangler.toml." },
        { status: 500 }
      );
    }

    const bytes = await file.arrayBuffer();
    const timestamp = Date.now();
    const ext = file.name.split(".").pop();
    const nameWithoutExt = file.name.replace(/\.[^/.]+$/, "");
    const filename = `${nameWithoutExt}-${timestamp}.${ext}`;
    const key = `${folder}/${filename}`;

    await r2.put(key, bytes, {
      httpMetadata: { contentType: file.type },
    });

    const r2Domain = process.env.R2_PUBLIC_URL || "";
    const url = r2Domain ? `${r2Domain}/${key}` : `/${key}`;

    return NextResponse.json({ url, filename });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: "Failed to upload file" }, { status: 500 });
  }
}
