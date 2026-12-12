export const EVENT_SCHEMA = {
    app_launch: { required: ['scene', 'launch_from'], optional: [] },
    page_view: { required: ['path'], optional: ['referrer'] },
    resource_click: { required: ['resource_id', 'position'], optional: [] },
    lead_submit: { required: ['form_id', 'success'], optional: [] },
    user_login: { required: ['method', 'has_session'], optional: [] },
};
