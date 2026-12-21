export type TitleMenuOptionId = 'continue' | 'new-game'

export interface TitleMenuOption {
  id: TitleMenuOptionId
  label: string
  disabled: boolean
}

export function createTitleMenuOptions(hasSave: boolean): TitleMenuOption[] {
  return [
    {
      id: 'continue',
      label: 'Continue',
      disabled: !hasSave,
    },
    {
      id: 'new-game',
      label: 'New Game',
      disabled: false,
    },
  ]
}
