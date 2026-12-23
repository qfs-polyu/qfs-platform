import DemoPage from '@/components/demo/DemoPage';

/**
 * The backtest lab: the first demo of the platform, told as a scroll story.
 * It takes over the whole screen; /demo leads here.
 */
export default function Page({params}: {params: Promise<{locale: string}>}) {
  return <DemoPage params={params} path="/learn/lab" />;
}
