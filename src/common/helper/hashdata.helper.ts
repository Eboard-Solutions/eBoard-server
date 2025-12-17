import * as argon2 from 'argon2';

//hash data
export async function hashData(data: string): Promise<string> {
  try {
    return await argon2.hash(data);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error('Error hashing data: ' + message);
  }
}

//compare hashed data
export async function compareHashData(
  data: string,
  hash: string,
): Promise<boolean> {
  try {
    return await argon2.verify(hash, data);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error('Error comparing hashed data: ' + message);
  }
}
