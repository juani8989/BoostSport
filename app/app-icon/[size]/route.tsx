import { appIcon } from '@/lib/app-icon'

const sizes = ['192', '512']
export const generateStaticParams = () => sizes.map((size) => ({ size }))
export const dynamicParams = false

export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  return appIcon(Number((await params).size))
}
