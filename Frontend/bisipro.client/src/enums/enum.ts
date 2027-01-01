export const BisiType = {
  FixedRotation: 1,
  Auction: 2,
  LuckyDraw: 3,
  ManualSelection: 4,
} as const;

export type BisiType = typeof BisiType[keyof typeof BisiType];

export const KycStatus = {
  NotStarted: 1,
  Pending: 2,
  Completed: 3,
  Rejected: 4,
} as const;

export type KycStatus = typeof KycStatus[keyof typeof KycStatus];

export const JoinRequestStatus = {
  Pending: 1,
  Approved: 2,
  Rejected: 3,
  Cancelled: 4,
} as const;

export type JoinRequestStatus = typeof JoinRequestStatus[keyof typeof JoinRequestStatus];



export const AuctionStatus = {
  /** Not started yet. */
  Scheduled: 1,
  Live: 2,
  Paused: 3,
  Sold: 4,
  Cancelled: 5,
} as const;

export type AuctionStatus = typeof AuctionStatus[keyof typeof AuctionStatus];
