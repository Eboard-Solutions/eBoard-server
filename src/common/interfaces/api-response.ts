// src/common/interfaces/api-responses.interface.ts

export interface ResponseObject<T> {
  statusCode: number;
  message: string;
  data?: T;
  totalRecords?: number;
}

export interface AuthenticationResponse<T> {
  statusCode: number;
  message: string;
  data?: T;
  accessToken?: string;
}
