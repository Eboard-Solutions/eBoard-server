import bcrypt from 'bcrypt';

//hash data
export async function hashData(data: string): Promise<string> {
  try {
    const saltRounds = 10;
    const hashedData = await bcrypt.hash(data, saltRounds);
    return hashedData;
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
    const isMatch = await bcrypt.compare(data, hash);
    return isMatch;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error('Error comparing hashed data: ' + message);
  }
}
