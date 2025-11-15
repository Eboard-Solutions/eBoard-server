// export async function hashData(data: string): Promise<string> {
//   const salt = await bcrypt.genSalt(10);
//   const hashData = await bcrypt.hash(data, salt);
//   return hashData;
// }

//compare hashed data
export function compareHashData(data: string, hash: string) {
  return await bcrypt.compare(data, hash);
}

const async hashData = (data: string): Promise<string>=>{
    const salt = await bcrypt.genSalt(10);
    const hashData = await bcrypt.hash(data, salt);
    return hashData;
}
export default hashData;