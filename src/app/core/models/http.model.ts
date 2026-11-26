/** Response of GET /http/{code} */
export interface HttpStatusResponse {
  status: string;
  message: string;
}

export type HttpMethod = 'GET' | 'POST';

/** One test request on the API status lab page. */
export interface StatusProbe {
  code: number;
  label: string;
  method: HttpMethod;
  url: string;
  meaning: string;
  uiAction: string;
  body?: { title: string };
}

export interface ProbeResult {
  probe: StatusProbe;
  receivedStatus: number;
  passed: boolean;
  message: string;
}
