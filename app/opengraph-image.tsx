import { ImageResponse } from "next/og";

export const alt = "CommitReceipt — your GitHub commits, printed";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          overflow: "hidden",
          background: "#111112",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            position: "absolute",
            width: 520,
            height: 520,
            borderRadius: 520,
            background: "#7f1d1d",
            opacity: 0.55,
            left: -180,
            top: -190,
          }}
        />
        <div
          style={{
            position: "absolute",
            width: 380,
            height: 380,
            borderRadius: 380,
            background: "#713f12",
            opacity: 0.45,
            right: -100,
            bottom: -150,
          }}
        />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            width: 670,
            height: "100%",
            paddingLeft: 78,
            position: "relative",
          }}
        >
          <div
            style={{
              display: "flex",
              color: "#f87171",
              fontSize: 26,
              fontWeight: 800,
              letterSpacing: 7,
              textTransform: "uppercase",
            }}
          >
            Seoul Builder Day
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 24,
              fontSize: 78,
              fontWeight: 900,
              letterSpacing: -3,
            }}
          >
            CommitReceipt
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 22,
              color: "#d4d4d8",
              fontSize: 34,
              lineHeight: 1.25,
              width: 560,
            }}
          >
            your GitHub commits, printed as a Korean convenience-store receipt
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 38,
              alignItems: "center",
              color: "#fde68a",
              fontSize: 28,
              fontWeight: 800,
            }}
          >
            PRINT YOURS IN 5 SECONDS →
          </div>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 530,
            height: "100%",
            position: "relative",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: 330,
              height: 500,
              background: "#fbfaf4",
              color: "#18181b",
              transform: "rotate(4deg)",
              padding: "34px 30px",
              boxShadow: "0 30px 80px rgba(0,0,0,.55)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "center", fontSize: 25, fontWeight: 900 }}>
              BUILDER DAY STORE
            </div>
            <div style={{ display: "flex", justifyContent: "center", marginTop: 8, fontSize: 16 }}>
              Gangnam Finance Branch
            </div>
            <div style={{ display: "flex", marginTop: 24, borderTop: "3px dashed #71717a" }} />
            {[
              ["FIX FRIED RICE", "x26"],
              ["MERGE BIBIMBAP", "x44"],
              ["3AM SNACK", "x2"],
              ["WEEKEND SHIFT", "x19"],
            ].map(([name, qty]) => (
              <div key={name} style={{ display: "flex", justifyContent: "space-between", marginTop: 19, fontSize: 18, fontWeight: 700 }}>
                <div>{name}</div>
                <div>{qty}</div>
              </div>
            ))}
            <div style={{ display: "flex", marginTop: 24, borderTop: "3px dashed #71717a" }} />
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 22, fontSize: 24, fontWeight: 900 }}>
              <div>TOTAL</div>
              <div>KRW 262,900</div>
            </div>
            <div style={{ display: "flex", justifyContent: "center", marginTop: 30, fontSize: 42 }}>🧾</div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
