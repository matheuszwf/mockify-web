import { useRules } from '@/hooks/use-rules'
import { useNetworkFeed } from '@/hooks/use-network-feed'
import { LiveNetwork } from '@/components/live/live-network'

interface LivePageProps {
  logNetwork: boolean
  onOpenRule: (id: string) => void
}

export function LivePage({ logNetwork, onOpenRule }: LivePageProps) {
  const { rules } = useRules()
  const { events, shown, mockedOnly, setMockedOnly, clear } = useNetworkFeed(logNetwork)
  return (
    <LiveNetwork
      feed={events}
      shown={shown}
      rules={rules}
      mockedOnly={mockedOnly}
      setMockedOnly={setMockedOnly}
      onClear={clear}
      onOpenRule={onOpenRule}
    />
  )
}
