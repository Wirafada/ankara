import { requireRole } from "@/lib/server/roles";
import { z } from "zod";

const json = (d: unknown, s = 200) => Response.json(d, { status: s, headers: { "Cache-Control": "no-store" } });

const inputSchema = z.object({
  region_id: z.string().min(1).max(100),
  lat_round: z.coerce.number().min(-90).max(90).optional(),
  lng_round: z.coerce.number().min(-180).max(180).optional(),
  text: z.string().trim().min(10).max(2000),
});

export async function POST(req: Request) {
  const who = await requireRole(req, "laporan:kirim");
  if (!who.ok) return json({ ok: false }, who.status);

  const contentLength = Number(req.headers.get("content-length") || 0);
  if (contentLength > 6_000_000) {
    return json({ error: "Request terlalu besar (max 6MB)" }, 413);
  }

  try {
    const formData = await req.formData();
    
    const input = inputSchema.safeParse({
      region_id: formData.get("region_id"),
      lat_round: formData.get("lat_round"),
      lng_round: formData.get("lng_round"),
      text: formData.get("text"),
    });
    
    if (!input.success) {
      return json({ error: "Input tidak valid", details: input.error.flatten() }, 400);
    }

    const { data: region } = await who.db
      .from("regions")
      .select("id")
      .eq("id", input.data.region_id)
      .maybeSingle();
    
    if (!region) {
      return json({ error: "Wilayah tidak ditemukan" }, 400);
    }

    let photoPath: string | null = null;
    const photoFile = formData.get("photo");
    
    if (photoFile && photoFile instanceof File) {
      if (photoFile.size > 5_242_880) {
        return json({ error: "Foto terlalu besar (max 5MB)" }, 413);
      }
      
      const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
      if (!allowedTypes.includes(photoFile.type)) {
        return json({ error: "Format foto tidak valid (hanya jpg, png, webp)" }, 400);
      }

      const fileName = `${who.userId}/${Date.now()}-${photoFile.name.replace(/[^a-zA-Z0-9.-]/g, "")}`;
      const { data: uploadData, error: uploadError } = await who.db.storage
        .from("citizen-reports")
        .upload(fileName, photoFile, {
          contentType: photoFile.type,
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) {
        console.error("Upload error:", uploadError);
        return json({ error: "Gagal mengupload foto" }, 500);
      }

      photoPath = uploadData.path;
    }

    const { data: report, error: insertError } = await who.db
      .from("citizen_reports")
      .insert({
        user_id: who.userId,
        region_id: input.data.region_id,
        lat_round: input.data.lat_round || null,
        lng_round: input.data.lng_round || null,
        text: input.data.text,
        photo_path: photoPath,
        status: "pending",
      })
      .select("id, region_id, text, photo_path, status, created_at")
      .single();

    if (insertError) {
      console.error("Insert error:", insertError);
      return json({ error: "Gagal menyimpan laporan" }, 500);
    }

    return json(
      {
        ok: true,
        report: {
          ...report,
          photo_url: photoPath
            ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/citizen-reports/${photoPath}`
            : null,
        },
      },
      201
    );
  } catch (error) {
    console.error("Citizen report error:", error);
    return json({ error: "Kesalahan server" }, 500);
  }
}