import Twilio from "twilio";
import type { Client as TwilioClient } from "twilio";
import { validateRequest } from "twilio/lib/webhooks/webhooks.js";

export type OtpChannel = "sms" | "whatsapp";

export interface TwilioConfig {
  accountSid: string;
  authToken: string;
  verifyServiceSid: string;
}

let client: TwilioClient | null = null;
let verifyServiceSid: string | null = null;
let authTokenRef: string | null = null;

export function initTwilio(config: TwilioConfig): TwilioClient {
  if (!client) {
    client = Twilio(config.accountSid, config.authToken);
    verifyServiceSid = config.verifyServiceSid;
    authTokenRef = config.authToken;
  }
  return client;
}

export function getTwilioClient(): TwilioClient {
  if (!client) {
    throw new Error("Twilio client not initialised");
  }
  return client;
}

function formatPhoneForChannel(rawPhone: string, channel: OtpChannel): string {
  const trimmed = rawPhone.trim();
  if (channel === "whatsapp") {
    if (trimmed.startsWith("whatsapp:")) {
      return trimmed;
    }
    return `whatsapp:${trimmed.replace(/^whatsapp:/, "")}`;
  }
  return trimmed.startsWith("whatsapp:") ? trimmed.replace(/^whatsapp:/, "") : trimmed;
}

export async function startVerification(phone: string, channel: OtpChannel): Promise<void> {
  const twilio = getTwilioClient();
  if (!verifyServiceSid) {
    throw new Error("Twilio Verify SID missing");
  }
  await twilio.verify.v2.services(verifyServiceSid).verifications.create({
    to: formatPhoneForChannel(phone, channel),
    channel,
  });
}

export async function verifyCode(phone: string, code: string, channel?: OtpChannel): Promise<boolean> {
  const twilio = getTwilioClient();
  if (!verifyServiceSid) {
    throw new Error("Twilio Verify SID missing");
  }
  const formattedPhone = channel ? formatPhoneForChannel(phone, channel) : phone;
  try {
    const verification = await twilio.verify.v2
      .services(verifyServiceSid)
      .verificationChecks.create({ to: formattedPhone, code });
    if (verification.status === "approved") {
      return true;
    }
    if (!channel && formattedPhone === phone && phone.startsWith("whatsapp:")) {
      const fallback = await twilio.verify.v2
        .services(verifyServiceSid)
        .verificationChecks.create({ to: formatPhoneForChannel(phone, "whatsapp"), code });
      return fallback.status === "approved";
    }
    return false;
  } catch (error) {
    if (!channel) {
      const fallback = await twilio.verify.v2
        .services(verifyServiceSid)
        .verificationChecks.create({ to: formatPhoneForChannel(phone, "whatsapp"), code });
      return fallback.status === "approved";
    }
    throw error;
  }
}

export function validateTwilioSignature({
  signature,
  url,
  params,
}: {
  signature: string | undefined;
  url: string;
  params: Record<string, unknown>;
}): boolean {
  if (!authTokenRef) {
    throw new Error("Twilio auth token not initialised");
  }
  if (!signature) {
    return false;
  }
  return validateRequest(authTokenRef, signature, url, params);
}
