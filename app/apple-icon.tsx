import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#161D2F",
          borderRadius: 40,
        }}
      >
        <div
          style={{
            width: 84,
            height: 84,
            borderRadius: 999,
            background: "#F8FAFC",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: "6px solid rgba(248, 250, 252, 0.25)",
          }}
        >
          <div
            style={{
              width: 34,
              height: 12,
              borderRadius: 999,
              background: "#161D2F",
            }}
          />
        </div>
      </div>
    ),
    { ...size }
  );
}
