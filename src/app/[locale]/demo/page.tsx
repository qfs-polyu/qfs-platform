import DemoPage from '@/components/demo/DemoPage';

/** The interactive demo, inside the platform. It is not in the navigation. */
export default function Page({params}: {params: Promise<{locale: string}>}) {
  return <DemoPage params={params} path="/demo" />;
}
