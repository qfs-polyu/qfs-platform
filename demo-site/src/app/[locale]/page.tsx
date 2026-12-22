import DemoPage from '@/components/demo/DemoPage';

/** The front page of the demo site: one chapter of the backtest lab, told as a scroll story. */
export default function Page({params}: {params: Promise<{locale: string}>}) {
  return <DemoPage params={params} path="/" />;
}
