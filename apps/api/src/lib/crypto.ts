const encoder = new TextEncoder();

/** AES-GCM, stored as base64 of the 12-byte IV followed by the ciphertext. */
export const encrypt = async (text: string, secret: string) => {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const sealed = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await deriveKey(secret),
    encoder.encode(text),
  );
  return Buffer.concat([iv, new Uint8Array(sealed)]).toString("base64");
};

/** Null when the value was changed or was sealed with another secret. */
export const decrypt = async (value: string, secret: string) => {
  const bytes = Buffer.from(value, "base64");
  try {
    const opened = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytes.subarray(0, 12) },
      await deriveKey(secret),
      bytes.subarray(12),
    );
    return new TextDecoder().decode(opened);
  } catch {
    return null;
  }
};

const deriveKey = async (secret: string) => {
  const material = await crypto.subtle.importKey("raw", encoder.encode(secret), "HKDF", false, [
    "deriveKey",
  ]);
  return crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: new Uint8Array(),
      info: encoder.encode("commate oauth tokens"),
    },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
};
