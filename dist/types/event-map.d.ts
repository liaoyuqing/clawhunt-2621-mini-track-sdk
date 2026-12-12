/**
 * Event catalogue consumed from S3-TRK-001 (event typing task).
 * While S3-TRK-001 is not merged, this file is the local stub: replace the
 * interfaces with the generated ones, the track() signature stays the same.
 */
export interface EventMap {
    app_launch: {
        scene: number;
        launch_from: string;
    };
    page_view: {
        path: string;
        referrer?: string;
    };
    resource_click: {
        resource_id: string;
        position: number;
    };
    lead_submit: {
        form_id: string;
        success: boolean;
    };
    user_login: {
        method: 'wechat' | 'sms';
        has_session: boolean;
    };
}
export type EventName = keyof EventMap;
export type PropsOf<E extends EventName> = EventMap[E];
/** Runtime mirror of EventMap, used only by the development-mode validator. */
export interface EventSchema {
    required: string[];
    optional: string[];
}
export declare const EVENT_SCHEMA: Record<EventName, EventSchema>;
