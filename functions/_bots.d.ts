export declare const VISIT_COOKIE_NAME: string;
export declare const isLikelyBot: (request: Pick<Request, "headers">) => boolean;
export declare const hasVisitCookie: (request: Pick<Request, "headers">) => boolean;
export declare const hasSameOriginReferrer: (request: Pick<Request, "headers">) => boolean;
export declare const isLikelyAutomatedClick: (request: Pick<Request, "headers">) => boolean;
