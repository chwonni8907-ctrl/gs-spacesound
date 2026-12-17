// 경산고 교내 와이파이에서만 웹앱(그림·음원 포함)이 열리게 하는 문지기
// Vercel 프로젝트 설정 > Environment Variables 에 두 값을 넣어요.
//   SCHOOL_IPS   : 학교 와이파이 공인 IP. 여러 개면 쉼표로. 예) 211.123.45.67, 211.123.45.0/24
//   TEACHER_PASS : 선생님이 집에서 미리 볼 때 쓰는 암호. 주소 끝에 ?pass=암호 를 붙이면 30일 동안 열려요.
import { ipAddress, next } from '@vercel/functions';

const toNum = ip => ip.split('.').reduce((a, b) => (a << 8) + (+b), 0) >>> 0;
function inRange(ip, rule) {
  if (!/^\d+\.\d+\.\d+\.\d+$/.test(ip)) return false;
  const [base, bits = '32'] = rule.split('/');
  const mask = +bits === 0 ? 0 : (~0 << (32 - +bits)) >>> 0;
  return (toNum(ip) & mask) === (toNum(base) & mask);
}

const BLOCK = ip => `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>경뫼 공간 사운드 프로젝트</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0e1a3f;color:#eef1fb;font-family:system-ui,sans-serif;text-align:center;padding:24px">
<div><div style="font-size:48px">📶</div>
<h1 style="font-size:22px;margin:12px 0">학교 와이파이에 연결해 주세요</h1>
<p style="line-height:1.7;color:#a9b6dc">[경뫼 공간 사운드 프로젝트]는 경산고 교내 와이파이에서만 열려요.<br>와이파이를 연결한 뒤 QR을 다시 찍어 주세요.</p><p style="font-size:12px;color:#6f7ca6">접속 주소 ${ip||'알 수 없음'}</p></div></body></html>`;

export default function proxy(request) {
  const url = new URL(request.url);
  const pass = process.env.TEACHER_PASS || '';
  const cookie = request.headers.get('cookie') || '';

  // 선생님 통과 암호: ?pass=암호 로 들어오면 쿠키를 심고 원래 주소로 보내요
  if (pass && url.searchParams.get('pass') === pass) {
    url.searchParams.delete('pass');
    return new Response(null, { status: 302, headers: {
      Location: url.pathname + url.search + url.hash,
      'Set-Cookie': `ss_t=${encodeURIComponent(pass)}; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax`
    }});
  }
  if (pass && cookie.split(/;\s*/).includes('ss_t=' + encodeURIComponent(pass))) return next();

  const ip = ipAddress(request) || '';
  const rules = (process.env.SCHOOL_IPS || '').split(',').map(s => s.trim()).filter(Boolean);
  // 학교 IP를 아직 넣지 않았으면 누구나 열려요 (설치·시험 기간용)
  if (!rules.length) return next();
  if (rules.some(r => inRange(ip, r))) return next();

  // 학교 밖이면 막아요
  return new Response(BLOCK(ip.replace(/[^0-9a-fA-F:.]/g,'')), { status: 403, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}
