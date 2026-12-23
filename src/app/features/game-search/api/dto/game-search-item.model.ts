export interface GameSearchItem {
  gameId: string
  title: string
  coverUrl: string | null
  platforms: string[]
  nbPlatinumTrophies: number
  nbGoldTrophies: number
  nbSilverTrophies: number
  nbBronzeTrophies: number
  nbPlayers: number
}
