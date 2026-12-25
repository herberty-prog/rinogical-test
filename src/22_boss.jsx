/* ================= ボス：ダーク・ナンバー ================= */
function DarkNumber({ hit, chance = false, defeated = false, src = assetUrl(ASSETS.bosses.darknumber), tokens }) {
  const [imgErr, setImgErr] = useState(false);
  const useImg = src && !imgErr;
  const nums = tokens && tokens.length ? tokens : ["7", "-3", "5", "-8", "0", "-1", "9", "-4"];
  return (
    <div style={{ width: 240, height: 150, position: "relative", margin: "0 auto" }}>
      {nums.map((n, i) => (
        <span key={i} style={{
          position: "absolute", left: 24 + (i * 27) % 200, top: 90, whiteSpace: "nowrap",
          fontWeight: 800, fontSize: 18 + (i % 3) * 6, color: i % 2 ? C.aqua : C.gold,
          textShadow: "0 0 10px rgba(110,231,224,.7)",
          animation: `rino-numrise ${2.4 + (i % 4) * 0.5}s ease-in-out ${i * 0.3}s infinite`,
        }}>{n}</span>
      ))}
      {/* とどめ：光の粒がのぼる */}
      {defeated && [0, 1, 2, 3, 4, 5, 6, 7].map(i => (
        <span key={"light" + i} style={{ position: "absolute", left: 40 + i * 21, top: 65 + (i % 3) * 20, width: 10 + (i % 3) * 4, height: 10 + (i % 3) * 4,
          borderRadius: "50%", background: i % 2 ? C.gold : C.aqua, boxShadow: `0 0 12px ${i % 2 ? C.gold : C.aqua}`, opacity: 0,
          animation: `rino-lightup 1.2s ease-out ${0.2 + i * 0.05}s both` }} />
      ))}
      <div style={{
        opacity: defeated ? 0 : 1,
        filter: chance && !defeated ? `drop-shadow(0 0 14px ${C.gold})` : undefined,
        animation: defeated ? "rino-defeat 1.2s ease forwards" : hit ? "rino-hit .45s ease" : chance ? "rino-chance 1.8s ease-in-out infinite" : "rino-slime 2.6s ease-in-out infinite" }}>
        {useImg ? (
          <img src={src} alt="" width={176} height={150} onError={() => setImgErr(true)}
            style={{ objectFit: "contain", display: "block", margin: "0 auto" }} />
        ) : (
        <svg viewBox="0 0 240 200" width={180} height={150} style={{ overflow: "visible", display: "block", margin: "0 auto" }}>
          <defs>
            <radialGradient id="sl" cx="42%" cy="34%"><stop offset="0%" stopColor="#3a2a63" /><stop offset="100%" stopColor={C.slime} /></radialGradient>
          </defs>
          <ellipse cx="120" cy="182" rx="74" ry="12" fill="#000" opacity=".35" />
          <path d="M40 150 Q26 96 70 78 Q92 40 120 64 Q150 40 172 80 Q216 98 200 152 Q204 184 120 184 Q36 184 40 150 Z" fill="url(#sl)" stroke="#5b3fa0" strokeWidth="3" />
          <ellipse cx="86" cy="92" rx="16" ry="10" fill="#fff" opacity=".12" />
          <circle cx="96" cy="128" r="13" fill={C.gold} /><circle cx="98" cy="130" r="6" fill="#1a1430" />
          <circle cx="148" cy="128" r="13" fill={C.gold} /><circle cx="150" cy="130" r="6" fill="#1a1430" />
          <path d="M96 158 Q120 146 144 158" fill="none" stroke="#9b7fd6" strokeWidth="4" strokeLinecap="round" />
        </svg>
        )}
      </div>
    </div>
  );
}
