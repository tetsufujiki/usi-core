import sharp from "sharp"

export const dynamic = "force-static"

// Bake the original sRGB white knockout into alpha before display color conversion.
export async function GET() {
  const { data, info } = await sharp("public/usi-mark.png")
    .toColourspace("srgb").ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  for (let i = 0; i < data.length; i += 4) {
    data[i + 3] = Math.round(data[i + 3] * Math.max(0, 1.04 * data[i] / 255 - 0.04))
    data[i] = data[i + 1] = data[i + 2] = 255
  }
  const png = await sharp(data, { raw: info }).png().toBuffer()
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } })
}
