export type Step = { done: number; total: number; loading?: boolean };
export type Manifest = [string, string][];
export type WarmResult = { ok: boolean; cached?: number; failed?: number; bytes?: number; files?: Manifest };
export function askWorker(worker: ServiceWorker, urls: string[], progress?: (step: Step) => void): Promise<WarmResult> {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const finish = (result: WarmResult) => {
      window.clearTimeout(timer);
      channel.port1.close();
      resolve(result);
    };
    const timer = window.setTimeout(() => finish({ ok: false }), 60_000);
    channel.port1.onmessage = ({ data }) => {
      if ('done' in data) progress?.(data);
      else finish(data);
    };
    worker.postMessage({ type: 'warm', page: location.pathname, urls, progress: !!progress }, [channel.port2]);
  });
}
