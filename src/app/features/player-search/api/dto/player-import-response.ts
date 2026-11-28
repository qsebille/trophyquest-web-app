export interface PlayerImportResponse {
  requestId: string | null;
  status: 'PENDING' | 'SUCCEEDED' | 'ALREADY_EXISTS' | 'PROFILE_UNAVAILABLE' | 'PRIVATE_TROPHIES' | 'UNAVAILABLE' | 'FAILED';
  playerId: string | null;
}
