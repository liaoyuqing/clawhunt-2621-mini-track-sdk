import { init, track } from '../src/index';
import type { EventMap, EventName, PropsOf } from '../src/event-map';

init({ endpoint: 'https://collect.example.test/track', appVersion: '1.0.0', siteId: 'site-001' });

// Positive cases: every declared event accepts its own props shape.
track('app_launch', { scene: 1001, launch_from: 'icon' });
track('page_view', { path: 'pages/member/index', referrer: 'pages/home/index' });
track('resource_click', { resource_id: 'res-001', position: 1 });
track('lead_submit', { form_id: 'form-001', success: true });
track('user_login', { method: 'wechat', has_session: false });

// @ts-expect-error AC2: an event name that is not declared must not compile
track('not_exist_event', { path: 'pages/a' });

// @ts-expect-error AC2: a prop the event does not declare must not compile
track('resource_click', { resource_id: 'res-001', position: 1, not_a_prop: true });

// @ts-expect-error AC2: a declared event missing a required prop must not compile
track('resource_click', { resource_id: 'res-001' });

// @ts-expect-error AC2: props of a different event must not compile
track('page_view', { form_id: 'form-001' });

// @ts-expect-error AC2: a wrong literal type in props must not compile
track('user_login', { method: 'email', has_session: true });

// Positive type-level guards, proving the exported types stay usable downstream.
const name: EventName = 'lead_submit';
const props: PropsOf<typeof name> = { form_id: 'form-001', success: true };
const map: Partial<EventMap> = { lead_submit: props };
void map;
