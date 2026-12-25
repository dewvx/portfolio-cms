import { z } from 'zod';
import { AppError } from './errors';
import { createRateLimiter } from './rate-limit';

const LINE_PUSH_API_URL = 'https://api.line.me/v2/bot/message/push';
const LINE_MAX_TEXT_LENGTH = 4900;

export const contactFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'กรุณากรอกชื่ออย่างน้อย 2 ตัวอักษร')
    .max(100, 'ชื่อยาวเกินกำหนด'),
  contact: z
    .string()
    .trim()
    .min(3, 'กรุณากรอกอีเมล เบอร์โทร หรือ LINE ID สำหรับติดต่อกลับ')
    .max(150, 'ข้อมูลติดต่อกลับยาวเกินกำหนด'),
  subject: z.string().trim().max(120, 'หัวข้อยาวเกินกำหนด').optional().default(''),
  message: z
    .string()
    .trim()
    .min(10, 'กรุณากรอกข้อความอย่างน้อย 10 ตัวอักษร')
    .max(2000, 'ข้อความยาวเกิน 2,000 ตัวอักษร'),
  website: z.string().optional().default(''),
});

export const contactRateLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 5,
});

export type ContactMessagePayload = {
  name: string;
  contact: string;
  subject?: string;
  message: string;
};

export function isLineMessagingConfigured(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return Boolean(
    env.LINE_CHANNEL_ACCESS_TOKEN?.trim() && env.LINE_USER_ID?.trim(),
  );
}

export function formatContactLineMessage(payload: ContactMessagePayload): string {
  const lines = [
    'มีข้อความติดต่อใหม่จากพอร์ตโฟลิโอ',
    `ชื่อ: ${payload.name.trim()}`,
    `ช่องทางติดต่อกลับ: ${payload.contact.trim()}`,
  ];

  const subject = payload.subject?.trim();
  if (subject) {
    lines.push(`หัวข้อ: ${subject}`);
  }

  lines.push('', 'ข้อความ:', payload.message.trim());

  const fullText = lines.join('\n');
  return fullText.length > LINE_MAX_TEXT_LENGTH
    ? `${fullText.slice(0, LINE_MAX_TEXT_LENGTH - 3)}...`
    : fullText;
}

export type SendLinePushOptions = {
  token?: string;
  to?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
};

export async function sendLinePushMessage(
  text: string,
  options?: SendLinePushOptions,
): Promise<void> {
  const token = (options?.token ?? process.env.LINE_CHANNEL_ACCESS_TOKEN)?.trim();
  const to = (options?.to ?? process.env.LINE_USER_ID)?.trim();

  if (!token || !to) {
    throw new AppError(
      'ระบบแจ้งเตือน LINE ยังไม่พร้อมใช้งาน กรุณาติดต่อผ่านอีเมลหรือช่องทางอื่นแทน',
      503,
      'LINE_NOT_CONFIGURED',
    );
  }

  const fetchImpl = options?.fetchImpl ?? fetch;
  const timeoutMs = options?.timeoutMs ?? 8000;

  let response: Response;
  try {
    response = await fetchImpl(LINE_PUSH_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to,
        messages: [
          {
            type: 'text',
            text: text.slice(0, LINE_MAX_TEXT_LENGTH),
          },
        ],
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new AppError(
      'ไม่สามารถส่งแจ้งเตือนไปยัง LINE ได้ในขณะนี้ กรุณาลองใหม่หรือติดต่อทางอีเมล',
      502,
      'LINE_API_ERROR',
    );
  }

  if (!response.ok) {
    throw new AppError(
      'ไม่สามารถส่งแจ้งเตือนไปยัง LINE ได้ในขณะนี้ กรุณาลองใหม่หรือติดต่อทางอีเมล',
      502,
      'LINE_API_ERROR',
    );
  }
}
