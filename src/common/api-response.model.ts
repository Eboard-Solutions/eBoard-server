export interface ResponseProps<T> {
  statusCode: number;
  message: string;
  data?: T;
  pageInfo?: {
    totalElements?: number;
    totalRecords?: number;
    totalPages?: number;
    number?: number;
    currentPage?: number;
    last?: boolean;
    isLast?: boolean;
  };
}

export class ResponseObject<T> {
  statusCode: number;
  message: string;
  data?: T;

  totalRecords?: number;
  totalPages?: number;
  currentPage?: number;
  isLast?: boolean;

  constructor(props: ResponseProps<T>) {
    this.statusCode = props.statusCode;
    this.message = props.message;
    this.data = props.data;

    if (props.pageInfo) {
      this.totalRecords =
        props.pageInfo.totalElements ?? props.pageInfo.totalRecords;
      this.totalPages = props.pageInfo.totalPages;
      this.currentPage = props.pageInfo.number ?? props.pageInfo.currentPage;
      this.isLast = props.pageInfo.last ?? props.pageInfo.isLast;
    }
  }
}
