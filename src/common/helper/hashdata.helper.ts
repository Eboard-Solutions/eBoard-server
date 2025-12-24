import * as bcrypt from 'bcrypt';

//hash data
export async function hashData(data: string): Promise<string> {
  try {
    const salt = await bcrypt.genSalt();
    return await bcrypt.hash(data, salt);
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
    return await bcrypt.compare(data, hash);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error('Error comparing hashed data: ' + message);
  }
}
