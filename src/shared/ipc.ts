export const IPC = {
  SELECT_VIDEO: 'dialog:select-video',
  OPEN_VIDEO: 'video:open',
  GET_PLAYER_STATE: 'player:get-state',
  PLAYER_COMMAND: 'player:command',
  PLAYER_STATE: 'player:state',
  VIDEO_SURFACE_BOUNDS: 'player:video-surface-bounds',
  CONVERT_VIDEO: 'conversion:start',
  CONVERSION_PROGRESS: 'conversion:progress'
} as const
