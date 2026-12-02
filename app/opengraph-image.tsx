import { ImageResponse } from "next/og";

export const alt = "Maskit | Mask anything. Share confidently.";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 84px",
          background: "#F4F5F8",
          color: "#161D2F",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 14,
                background: "#161D2F",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#F8FAFC",
                fontSize: 28,
                fontWeight: 700,
              }}
            >
              M
            </div>
            <span
              style={{
                fontSize: 34,
                fontWeight: 700,
                letterSpacing: "-0.02em",
              }}
            >
              Maskit
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "10px 20px",
              borderRadius: 999,
              background: "#FFFFFF",
              border: "1px solid #DDE2EA",
              fontSize: 20,
              color: "#4B5568",
            }}
          >
            100% on-device · maskit.space
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div
            style={{
              fontSize: 76,
              fontWeight: 700,
              lineHeight: 1.06,
              letterSpacing: "-0.03em",
              color: "#161D2F",
            }}
          >
            Mask anything. Share confidently.
          </div>
          <div
            style={{
              fontSize: 30,
              lineHeight: 1.4,
              color: "#4B5568",
              maxWidth: 960,
            }}
          >
            Detect faces automatically. Blur, pixelate, or cover them with
            emojis. You decide what stays visible.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: 16,
          }}
        >
          {["Emoji Masking", "Smart Blur", "Pixelation", "Solid Cover"].map(
            (item) => (
              <div
                key={item}
                style={{
                  padding: "12px 22px",
                  borderRadius: 12,
                  background: "#FFFFFF",
                  border: "1px solid #DDE2EA",
                  fontSize: 22,
                  fontWeight: 500,
                  color: "#161D2F",
                }}
              >
                {item}
              </div>
            )
          )}
        </div>
      </div>
    ),
    { ...size }
  );
}
