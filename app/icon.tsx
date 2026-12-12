import { ImageResponse } from "next/og";

export const runtime = "edge";
export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#101c35",
          borderRadius: "112px",
        }}
      >
        <svg width="350" height="350" viewBox="0 0 350 350" fill="none">
          <path d="M278 82H166C102 82 62 124 62 179C62 235 104 270 164 270H210" stroke="#D8BD79" strokeWidth="35" strokeLinecap="round"/>
          <path d="M188 178H287V277" stroke="#D8BD79" strokeWidth="35" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M205 270L287 188" stroke="#D8BD79" strokeWidth="35" strokeLinecap="round"/>
          <path d="M102 221V185M145 221V151M188 221V123" stroke="#F6F5F1" strokeWidth="13" strokeLinecap="round" opacity=".9"/>
        </svg>
      </div>
    ),
    { ...size }
  );
}
