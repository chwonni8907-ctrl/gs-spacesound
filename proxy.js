// 접속 제한 없음: 학교 와이파이가 아니어도 QR만 찍으면 누구나 열 수 있어요.
// (Vercel에 SCHOOL_IPS 값이 남아 있어도 더 이상 쓰지 않아요.)
import { next } from '@vercel/functions';

export default function proxy() {
  return next();
}
