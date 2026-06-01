import { useRules } from '@/hooks/use-rules'
import { useSettings } from '@/hooks/use-settings'
import type { useNetworkFeed } from '@/hooks/use-network-feed'
import { LiveNetwork } from '@/components/live/live-network'

interface LivePageProps {
  feed: ReturnType<typeof useNetworkFeed>
  onOpenRule: (id: string) => void
}

export function LivePage({ feed, onOpenRule }: LivePageProps) {
  const { rules } = useRules()
  const { settings } = useSettings()
  return (
    <LiveNetwork
      feed={feed.events}
      shown={feed.shown}
      rules={rules}
      mockedOnly={feed.mockedOnly}
      setMockedOnly={feed.setMockedOnly}
      onClear={feed.clear}
      onOpenRule={onOpenRule}
      feedCap={settings.feedCap}
    />
  )
}
