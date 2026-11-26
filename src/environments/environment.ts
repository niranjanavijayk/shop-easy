/** Single place for configuration (requirement R5). */
export interface Environment {
  apiUrl: string;
  pageSize: number;
  searchDebounceMs: number;
}

export const environment: Environment = {
  apiUrl: 'https://dummyjson.com',
  pageSize: 10,
  searchDebounceMs: 400,
};
