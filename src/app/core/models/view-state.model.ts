/** The outcomes of loading data. "Empty" is a ready state with zero items. */
export type ViewState<T> =
  | { status: 'loading' }
  | { status: 'error'; code: number; message: string }
  | { status: 'ready'; data: T };

export const LOADING: ViewState<never> = { status: 'loading' };
