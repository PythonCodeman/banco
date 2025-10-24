import { map } from 'rxjs/operators';

export interface ServiceResponse<T> {
  success: boolean;
  message?: string | null;
  data?: T | null;
  statusCode: number;
}

// RxJS operator to unwrap our ServiceResponse<T> shape.
// If statusCode >= 400 or success === false, it throws an Error with serviceStatusCode/serviceMessage.
export function unwrapServiceResponse<T>() {
  return map((resp: any) => {
    const r = resp as Partial<ServiceResponse<T>> | undefined;
    if (r && typeof r === 'object' && 'statusCode' in r!) {
      const status = (r as any).statusCode ?? 200;
      const success = (r as any).success;
      if (status >= 400 || success === false) {
        const err: any = new Error((r as any).message || 'Request failed');
        err.serviceStatusCode = status;
        err.serviceMessage = (r as any).message || null;
        throw err;
      }
      return (r as any).data as T;
    }
    // If backend didn't wrap, just return original value
    return resp as T;
  });
}
