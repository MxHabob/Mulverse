import { getLocale } from "#lib/paraglide/runtime.js";

const DICT: Record<string, [string, string]> = {
  bilingual_entry_failure: [
    "تعذر إنشاء الاقتراح، يمكنك متابعة الإدخال يدويًا.",
    "Couldn't create a suggestion. You can continue entering the information manually.",
  ],
  bilingual_entry_loading: [
    "جارٍ إعداد اقتراح محلي...",
    "Preparing a local suggestion...",
  ],
  common_action_cancel: ["إلغاء", "Cancel"],
  common_action_close: ["إغلاق", "Close"],
  common_action_delete: ["حذف", "Delete"],
  common_action_edit: ["تعديل", "Edit"],
  common_action_edit_simple: ["تعديل", "Edit"],
  common_action_export: ["تصدير", "Export"],
  common_action_import: ["استيراد", "Import"],
  common_action_share: ["مشاركة", "Share"],
  common_docs_delete_confirm: [
    "هل أنت متأكد من حذف هذه الوثيقة؟",
    "Are you sure you want to delete this document?",
  ],
  common_error_load_overview: [
    "فشل تحميل بيانات النظرة العامة",
    "Failed to load overview data",
  ],
  common_form_btn_create: ["إنشاء", "Create"],
  common_header_search: ["بحث...", "Search..."],
  common_phase_active: ["نشط", "Active"],
  common_print_multi_up_preview_loading: [
    "إنشاء المعاينة…",
    "Generating preview…",
  ],
  common_print_sheet_badge: ["شارة", "Badge"],
  common_print_sheet_custom: ["مقاس مخصص", "Custom size"],
  common_print_sheet_id_card: ["بطاقة هوية", "ID card"],
  common_retry: ["إعادة المحاولة", "Retry"],
  common_state_saving: ["جارٍ الحفظ...", "Saving..."],
  common_status_draft: ["مسودة", "Draft"],
  common_td_back_to_editor: ["العودة للمحرر", "Back to Editor"],
  common_td_body: ["نص أساسي", "Body Text"],
  common_td_body_sample: ["أضف نصاً أساسياً", "Add body text"],
  common_td_body_small: ["نص صغير", "Small Text"],
  common_td_body_small_sample: ["أضف نصاً صغيراً", "Add small text"],
  common_td_caption: ["تسمية توضيحية", "Caption"],
  common_td_caption_sample: ["أضف تسمية توضيحية", "Add a caption"],
  common_td_heading1: ["عنوان رئيسي", "Heading 1"],
  common_td_heading1_sample: ["أضف عنواناً رئيسياً", "Add a heading"],
  common_td_heading2: ["عنوان فرعي", "Heading 2"],
  common_td_heading2_sample: ["أضف عنواناً فرعياً", "Add a subheading"],
  common_td_heading3: ["عنوان صغير", "Heading 3"],
  common_td_heading3_sample: ["أضف عنواناً صغيراً", "Add a small heading"],
  common_td_label: ["عنوان حقل", "Label"],
  common_td_label_sample: ["عنوان الحقل", "Field Label"],
  common_td_number: ["رقم كبير", "Big Number"],
  common_td_number_sample: ["١٢٣٤", "1234"],
  common_td_panel_elements: ["العناصر", "Elements"],
  common_td_panel_media: ["الوسائط", "Media"],
  common_td_panel_pages: ["الرئيسية", "Pages"],
  common_td_panel_settings: ["الإعدادات", "Settings"],
  common_td_panel_text: ["النص", "Text"],
  common_td_panel_tools: ["الأدوات", "Tools"],
  common_titlebar_restore: ["استعادة", "Restore"],
  common_unassigned: ["غير محدد", "Unassigned"],
  common_year_status_archived: ["مؤرشفة", "Archived"],
  docforge_canvas_label: ["مساحة تصميم القالب", "Template design canvas"],
  settings_general_phone: ["هاتف التواصل", "Contact Phone"],
  settings_general_website: ["الموقع الإلكتروني الرسمي", "Official Website"],
  settings_nav_templates: ["قوالب المستندات", "Document Templates"],
  settings_template_marketplace_empty: [
    "لا توجد قوالب جاهزة تطابق بحثك.",
    "No ready-to-use templates match your search.",
  ],
  settings_template_marketplace_get: ["استخدام القالب", "Use template"],
  settings_template_marketplace_import_success: [
    "تم جلب القالب إلى مؤسستك ويمكن استخدامه دون اتصال.",
    "Template added to your organization and is available offline.",
  ],
  settings_template_marketplace_loading: ["جارٍ التحميل...", "Loading..."],
  settings_template_marketplace_offline: [
    "لمزامنة القوالب الجاهزة، افتح اتصال الإنترنت ثم حاول مرة أخرى.",
    "Connect to the internet to sync ready-to-use templates, then try again.",
  ],
  settings_template_marketplace_open: [
    "تصفح القوالب الجاهزة",
    "Browse ready templates",
  ],
  settings_template_marketplace_retry: ["إعادة المحاولة", "Retry"],
  settings_template_marketplace_search: [
    "ابحث باسم القالب أو وصفه",
    "Search by template name or description",
  ],
  settings_template_marketplace_title: [
    "القوالب الجاهزة",
    "Ready-to-use templates",
  ],
  settings_templates_action_archive: ["أرشفة", "Archive"],
  settings_templates_action_publish: ["نشر", "Publish"],
  settings_templates_action_set_default: [
    "تعيين كقالب افتراضي",
    "Set as default",
  ],
  settings_templates_archive_success: [
    "تم أرشفة القالب بنجاح",
    "Template archived successfully",
  ],
  settings_templates_create_btn: ["إنشاء قالب جديد", "Create Template"],
  settings_templates_default_badge: ["افتراضي", "Default"],
  settings_templates_empty: [
    "لا توجد تصاميم أو قوالب حالياً",
    "No designs or templates yet",
  ],
  settings_templates_empty_desc: [
    "ابدأ بإنشاء تصميم إعلاني أو قالب جديد، أو افتح محرر المقالات لكتابة مقال.",
    "Create your first ad design or template, or open the Article Studio to write an article.",
  ],
  settings_templates_filter_doc_all: ["كل الأنواع", "All Doc Types"],
  settings_templates_filter_entity_all: ["كل الكيانات", "All Entities"],
  settings_templates_load_error: [
    "تعذّر تحميل قوالب المستندات.",
    "Could not load document templates.",
  ],
  settings_templates_no_description: [
    "لا يوجد وصف لهذا القالب",
    "No description for this template",
  ],
  settings_templates_publish_success: [
    "تم تفعيل القالب بنجاح",
    "Template activated successfully",
  ],
  settings_templates_restore_success: [
    "تم استعادة القالب بنجاح",
    "Template restored successfully",
  ],
  settings_templates_search_placeholder: [
    "ابحث بالقوالب...",
    "Search templates...",
  ],
  settings_templates_set_default_success: [
    "تم تعيين القالب الافتراضي بنجاح",
    "Default template set successfully",
  ],
  shared_ui_add_asset: ["إضافة Asset", "Add Asset"],
  shared_ui_add_element: ["إضافة العنصر", "Add Element"],
  shared_ui_add_page: ["إضافة الصفحة", "Add Page"],
  shared_ui_add_variable: ["إضافة Variable", "Add Variable"],
  shared_ui_bring_elements_to_front: [
    "Bring العناصر إلى Front",
    "Bring Elements To Front",
  ],
  shared_ui_cut_elements: ["Cut العناصر", "Cut Elements"],
  shared_ui_delete_multiple_elements: [
    "حذف متعدد العناصر",
    "Delete Multiple Elements",
  ],
  shared_ui_delete_template_confirmation_title: [
    "حذف القالب التأكيد العنوان",
    "Delete Template Confirmation Title",
  ],
  shared_ui_duplicate_element: ["مكرر العنصر", "Duplicate Element"],
  shared_ui_duplicate_elements: ["مكرر العناصر", "Duplicate Elements"],
  shared_ui_editor_panels: ["لوحات المحرر", "Editor Panels"],
  shared_ui_element_component: ["العنصر Component", "Element Component"],
  shared_ui_element_conditional: ["العنصر Conditional", "Element Conditional"],
  shared_ui_element_footer: ["العنصر Footer", "Element Footer"],
  shared_ui_element_grid: ["العنصر Grid", "Element Grid"],
  shared_ui_element_header: ["العنصر Header", "Element Header"],
  shared_ui_element_page_break: ["العنصر الصفحة Break", "Element Page Break"],
  shared_ui_element_repeater: ["العنصر Repeater", "Element Repeater"],
  shared_ui_element_spacer: ["العنصر Spacer", "Element Spacer"],
  shared_ui_element_watermark: ["العنصر Watermark", "Element Watermark"],
  shared_ui_fit_contain: ["ملاءمة داخل الإطار", "Fit Contain"],
  shared_ui_fit_cover: ["ملء الإطار", "Fit Cover"],
  shared_ui_fit_fill: ["ملء المساحة", "Fit Fill"],
  shared_ui_font: ["الخط", "Font"],
  shared_ui_move_element: ["نقل العنصر", "Move Element"],
  shared_ui_move_elements: ["نقل العناصر", "Move Elements"],
  shared_ui_multiple_changes: ["متعدد Changes", "Multiple Changes"],
  shared_ui_none: ["لا شيء", "None"],
  shared_ui_page_x_of_y: ["الصفحة X Of Y", "Page X Of Y"],
  shared_ui_paste_elements: ["Paste العناصر", "Paste Elements"],
  shared_ui_pdf_preview: ["PDF المعاينة", "PDF Preview"],
  shared_ui_remove_element: ["إزالة العنصر", "Remove Element"],
  shared_ui_remove_page: ["إزالة الصفحة", "Remove Page"],
  shared_ui_remove_variable: ["إزالة Variable", "Remove Variable"],
  shared_ui_resize_element: ["Resize العنصر", "Resize Element"],
  shared_ui_resize_elements: ["Resize العناصر", "Resize Elements"],
  shared_ui_send_elements_to_back: [
    "Send العناصر إلى Back",
    "Send Elements To Back",
  ],
  shared_ui_system: ["النظام", "System"],
  shared_ui_template_archive_failed: [
    "القالب Archive فشل",
    "Template Archive Failed",
  ],
  shared_ui_template_create_failed: [
    "القالب إنشاء فشل",
    "Template Create Failed",
  ],
  shared_ui_template_created: ["القالب تم الإنشاء", "Template Created"],
  shared_ui_template_delete_failed: [
    "القالب حذف فشل",
    "Template Delete Failed",
  ],
  shared_ui_template_deleted: ["القالب Deleted", "Template Deleted"],
  shared_ui_template_editor_initialize_failed: [
    "القالب Editor Initialize فشل",
    "Template Editor Initialize Failed",
  ],
  shared_ui_template_name_required: [
    "القالب الاسم مطلوب",
    "Template Name Required",
  ],
  shared_ui_template_preview_failed: [
    "القالب المعاينة فشل",
    "Template Preview Failed",
  ],
  shared_ui_template_publish_failed: [
    "القالب Publish فشل",
    "Template Publish Failed",
  ],
  shared_ui_template_restore_failed: [
    "القالب استعادة فشل",
    "Template Restore Failed",
  ],
  shared_ui_template_save_failed: ["القالب حفظ فشل", "Template Save Failed"],
  shared_ui_type_array: ["النوع مصفوفة", "Type Array"],
  shared_ui_type_boolean: ["النوع منطقي", "Type Boolean"],
  shared_ui_type_date: ["النوع تاريخ", "Type Date"],
  shared_ui_type_image: ["النوع صورة", "Type Image"],
  shared_ui_type_number: ["النوع رقم", "Type Number"],
  shared_ui_type_string: ["النوع نص", "Type String"],
  shared_ui_update_element: ["تحديث العنصر", "Update Element"],
  shared_ui_update_multiple_elements: [
    "تحديث متعدد العناصر",
    "Update Multiple Elements",
  ],
  shared_ui_update_page_setup: ["تحديث الصفحة الإعداد", "Update Page Setup"],
  template_action_bring_to_front: [
    "إحضار للأمام / Bring to Front",
    "Bring to Front",
  ],
  template_action_copy: ["نسخ / Copy", "Copy"],
  template_action_cut: ["قص / Cut", "Cut"],
  template_action_delete: ["حذف / حذف", "Delete"],
  template_action_duplicate: ["تكرار / مكرر", "Duplicate"],
  template_action_group: ["تجميع", "Group"],
  template_action_hide: ["إخفاء / Hide", "Hide"],
  template_action_lock: ["إغلاق / Lock", "Lock"],
  template_action_paste: ["لصق / Paste", "Paste"],
  template_action_select_all: ["تحديد الكل / اختيار الكل", "Select All"],
  template_action_send_to_back: ["إرسال للخلف / Send to Back", "Send to Back"],
  template_action_show: ["إظهار / Show", "Show"],
  template_action_ungroup: ["فك التجميع", "Ungroup"],
  template_action_unlock: ["فك الإغلاق / Unlock", "Unlock"],
  template_ai_apply_design: [
    "تطبيق التصميم في المحرر",
    "Apply design in editor",
  ],
  template_ai_invalid_design: [
    "تعذر تطبيق التصميم المُنشأ. حاول إنشاءه مرة أخرى.",
    "The generated design could not be applied. Try generating it again.",
  ],
  template_ai_no_active_editor: [
    "افتح قالبًا في المحرر لتطبيق هذا التصميم",
    "Open a template in the editor to apply this design",
  ],
  template_asset_upload_failed: [
    "تعذر رفع الصورة.",
    "Could not upload the image.",
  ],
  template_asset_upload_missing_id: [
    "تعذر رفع الصورة: لم يُرجع الخادم معرّف الملف.",
    "The server did not return a file ID, so the image could not be uploaded.",
  ],
  template_asset_upload_success: [
    "تم رفع الصورة وإضافتها إلى الوسائط.",
    "Image uploaded and added to media.",
  ],
  template_asset_uploading: ["جارٍ رفع الصورة...", "Uploading image..."],
  template_auto_alignment: ["محاذاة", "Alignment"],
  template_auto_group: ["تجميع", "Group"],
  template_auto_position: ["وضع", "Position"],
  template_btn_add: ["إضافة", "Add"],
  template_btn_add_asset: ["إضافة أصل", "Add Asset"],
  template_btn_add_var: ["إضافة متغير", "Add Variable"],
  template_btn_preview: ["معاينة", "Preview"],
  template_btn_save: ["حفظ", "Save"],
  template_card_duplicate: ["نسخ القالب", "Duplicate template"],
  template_card_duplicated: [
    "تم نسخ القالب بنجاح",
    "Template duplicated successfully",
  ],
  template_cat_ads: ["الإعلانات والحملات", "Ads & Campaigns"],
  template_cat_all: ["الكل", "All"],
  template_cat_articles: ["المقالات والنشرات", "Articles & Editorial"],
  template_cat_brand: ["الهوية والبانرات", "Brand & Banners"],
  template_cat_corporate: ["المستندات المؤسسية", "Corporate & Legal"],
  editorial_studio_new_article: ["محرر المقالات", "Article Studio"],
  editorial_studio_manage_articles: ["إدارة المقالات", "Manage Articles"],
  studio_header_title: ["استوديو التصميم والمحرر", "Design & Editorial Studio"],
  studio_header_subtitle: [
    "تصميم الإعلانات والبانرات والقوالب وكتابة المقالات لمولفيرس",
    "Design Mulverse ads, banners, templates, and write editorial articles",
  ],
  editorial_untitled: ["مقال بدون عنوان", "Untitled Article"],
  editorial_loading: ["جارٍ تحميل محرر المقالات...", "Loading Editorial Studio..."],
  editorial_mode_write: ["كتابة", "Write"],
  editorial_mode_preview: ["معاينة", "Preview"],
  editorial_lang_ar: ["العربية", "Arabic"],
  editorial_lang_en: ["English", "English"],
  editorial_btn_save: ["حفظ المسودة", "Save Draft"],
  editorial_btn_publish: ["نشر", "Publish"],
  editorial_panel_blocks: ["العناصر", "Elements"],
  editorial_panel_media: ["الوسائط", "R2 Media"],
  editorial_panel_outline: ["الفهرس", "Outline"],
  editorial_panel_seo: ["السيو", "SEO"],
  editorial_panel_history: ["السجل", "History"],
  editorial_panel_blocks_title: ["إدراج عناصر المقال", "Insert Article Elements"],
  editorial_panel_media_title: ["مكتبة وسائط Cloudflare R2", "Cloudflare R2 Media"],
  editorial_panel_outline_title: ["فهرس العناوين", "Article Outline"],
  editorial_panel_seo_title: ["تحسين محركات البحث", "SEO & OpenGraph"],
  editorial_panel_history_title: ["سجل المراجعات", "Revision History"],
  editorial_elem_h2: ["عنوان رئيسي", "Heading 2"],
  editorial_elem_h3: ["عنوان فرعي", "Heading 3"],
  editorial_elem_quote: ["اقتباس", "Quote"],
  editorial_elem_list: ["قائمة نقطية", "Bullet List"],
  editorial_elem_olist: ["قائمة مرقمة", "Numbered List"],
  editorial_elem_code: ["كتلة كود", "Code Block"],
  editorial_elem_link: ["رابط", "Link"],
  editorial_elem_divider: ["فاصل", "Divider"],
  editorial_upload_r2: ["رفع صورة إلى R2", "Upload Image to R2"],
  editorial_uploading_r2: ["جارٍ الرفع إلى R2...", "Uploading to R2..."],
  editorial_upload_cover_r2: ["رفع صورة الغلاف إلى R2", "Upload Cover Image to R2"],
  editorial_replace_cover: ["تغيير الغلاف", "Replace Cover"],
  editorial_remove_cover: ["إزالة", "Remove"],
  editorial_insert_image: ["إدراج", "Insert"],
  editorial_set_cover: ["تعيين كغلاف", "Set Cover"],
  editorial_title_placeholder: ["عنوان المقال...", "Article title..."],
  editorial_subtitle_placeholder: ["عنوان فرعي مختصر (اختياري)...", "Optional subtitle..."],
  editorial_excerpt_placeholder: ["مقتطف يظهر في البطاقات والبحث...", "Short excerpt for cards and search..."],
  editorial_body_placeholder: [
    "اكتب المقال الطويل بصيغة Markdown هنا... يمكنك استخدام ## للعناوين، > للاقتباسات، ``` للأكواد، وإدراج الصور مباشرة من R2.",
    "Write your long-form article in Markdown... Use ## for headings, > for quotes, ``` for code blocks, and insert images from R2.",
  ],
  editorial_properties_title: ["خصائص المقال", "Article Properties"],
  editorial_prop_slug: ["الرابط المختصر (Slug)", "URL Slug"],
  editorial_prop_auto: ["توليد تلقائي", "Auto"],
  editorial_prop_type: ["نوع المنشور", "Post Type"],
  editorial_prop_category: ["التصنيف", "Category"],
  editorial_prop_status: ["الحالة", "Status"],
  editorial_prop_featured: ["مقال مميز", "Featured"],
  editorial_prop_product: ["المنتج المرتبط", "Linked Product"],
  editorial_prop_author: ["الكاتب", "Author"],
  editorial_prop_reviewer: ["المراجع", "Reviewer"],
  editorial_prop_unassigned: ["— غير محدد —", "— Unassigned —"],
  editorial_prop_tags: ["الوسوم", "Tags"],
  editorial_prop_revision_note: ["ملخص التعديل", "Revision Note"],
  editorial_prop_revision_placeholder: ["ما الذي تغير في هذه النسخة؟", "What changed in this revision?"],
  editorial_seo_title_en: ["عنوان SEO (EN)", "SEO Title (EN)"],
  editorial_seo_title_ar: ["عنوان SEO (AR)", "SEO Title (AR)"],
  editorial_seo_desc_en: ["وصف SEO (EN)", "Meta Description (EN)"],
  editorial_seo_desc_ar: ["وصف SEO (AR)", "Meta Description (AR)"],
  editorial_outline_empty: ["أضف عناوين ## أو ### ليظهر الفهرس تلقائياً.", "Add ## or ### headings to build the outline."],
  editorial_revisions_empty: ["لا توجد مراجعات مسجلة بعد.", "No revisions recorded yet."],
  editorial_status_draft: ["مسودة", "Draft"],
  editorial_status_review: ["قيد المراجعة", "In Review"],
  editorial_status_published: ["منشور", "Published"],
  editorial_status_archived: ["مؤرشف", "Archived"],
  editorial_type_article: ["مقال", "Article"],
  editorial_type_announcement: ["إعلان", "Announcement"],
  editorial_type_research: ["بحث", "Research"],
  editorial_type_engineering: ["هندسة تقنية", "Engineering"],
  editorial_type_event: ["فعالية", "Event"],
  editorial_type_case_study: ["دراسة حالة", "Case Study"],
  editorial_words: ["كلمة", "words"],
  editorial_chars: ["حرف", "chars"],
  editorial_min_read: ["دقيقة قراءة", "min read"],
  editorial_unsaved: ["تعديلات غير محفوظة", "Unsaved changes"],
  editorial_saved: ["محفوظ", "Saved"],
  editorial_err_title: ["العنوان مطلوب.", "Title is required."],
  editorial_err_category: ["يرجى اختيار التصنيف.", "Please select a category."],
  editorial_err_save: ["تعذّر حفظ المقال.", "Failed to save article."],
  editorial_err_upload: ["فشل الرفع إلى R2.", "R2 upload failed."],
  editorial_msg_saved: ["تم حفظ المقال بنجاح.", "Article saved."],
  editorial_msg_created: ["تم إنشاء المقال بنجاح.", "Article created."],
  editorial_msg_cover_updated: ["تم تحديث صورة الغلاف.", "Cover image updated."],
  editorial_msg_image_inserted: ["تم رفع الصورة إلى R2 وإدراجها.", "Image uploaded to R2 & inserted."],
  template_category_basic: ['basic", التسمية: "أساسي', 'basic", label: "Basic'],
  template_category_data: ['data", التسمية: "بيانات', 'data", label: "Data'],
  template_category_flow: ["تدفق", "Flow"],
  template_category_layout: [
    'layout", التسمية: "تخطيط',
    'layout", label: "Layout',
  ],
  template_category_logic: ["منطق", "Logic"],
  template_category_shapes: [
    'shapes", التسمية: "أشكال',
    'shapes", label: "Shapes',
  ],
  template_certificate_subject_row: [
    "المادة في الخانة {row}",
    "Subject in row {row}",
  ],
  template_certificate_subject_rows: [
    "ربط مواد الشهادة",
    "Certificate subject bindings",
  ],
  template_color_colors: ["الألوان", "Colors"],
  template_color_none: ["بلا لون", "No color"],
  template_color_opacity: ["شفافية", "Opacity"],
  template_color_picker_open: ["فتح منتقي الألوان", "Open color picker"],
  template_color_recent: ["الأخيرة", "Recent"],
  template_color_select_color: ["اختيار اللون {color}", "Select color {color}"],
  template_confirm_delete_asset: [
    "هل أنت متأكد من حذف هذا الأصل؟",
    "Are you sure you want to delete this asset?",
  ],
  template_create_hint: [
    "بعد الإنشاء يفتح المحرر لتخصيص التصميم والمحتوى.",
    "The editor opens after creation so you can customize the layout and content.",
  ],
  template_doc_annual_certificate: ["شهادة سنوية", "Annual Certificate"],
  template_doc_certificate: ["شهادات", "Certificates (Certificate)"],
  template_doc_custom: ["مستند مخصص", "Custom Document"],
  template_doc_id_card: ["بطاقات", "ID Cards (ID Card)"],
  template_doc_receipt: ["سندات", "Receipts (Receipt)"],
  template_doc_report: ["تقارير", "Reports (Report)"],
  template_doc_seating: ["بطاقات جلوس", "Seating Cards (Seating)"],
  template_doc_term_certificate: ["شهادة فصلية", "Term Certificate"],
  template_doc_transcript: ["كشف تفصيلي", "Transcript"],
  template_download_label: ["تنزيل", "Download"],
  template_download_pdf: ["تنزيل PDF", "Download PDF"],
  template_download_png: ["تنزيل صورة (PNG)", "Download Image (PNG)"],
  template_download_svg: ["تنزيل (SVG)", "Download (SVG)"],
  template_ds_academic_annual_result: ["الشهادة السنوية", "Annual Certificate"],
  template_ds_academic_class_results: [
    "كشف نتائج الصف والترتيب والأوائل",
    "Class Results and Rankings",
  ],
  template_ds_academic_monthly_kashf: [
    "كشف الدرجات الشهري وشهادة الفترة",
    "Monthly and Period Grade Sheet",
  ],
  template_ds_academic_term_result: ["شهادة الفصل الدراسي", "Term Certificate"],
  template_ds_academic_transcript: ["السجل الأكاديمي", "Academic Transcript"],
  template_ds_exam_control_sheets: [
    "كشوف التوقيع السري والرصد والغياب",
    "Secret Signatures, Grading and Absence",
  ],
  template_ds_exam_proctors: [
    "كشوف موظفي الكنترول والمراقبين",
    "Control Staff and Proctors",
  ],
  template_ds_exam_seating_plan: [
    "كشوف المناداة وأرقام الجلوس واللجان",
    "Exam Seating, Roll-Call and Committees",
  ],
  template_ds_finance_account_statement: [
    "كشف الحساب المالي",
    "Account Statement",
  ],
  template_ds_finance_accounting_report: [
    "التقارير المالية والمحاسبية",
    "Financial and Accounting Reports",
  ],
  template_ds_finance_fee_collection: [
    "كشوف الرسوم الدراسية والتحصيل والمتأخرات",
    "Tuition Fees, Collection and Arrears",
  ],
  template_ds_finance_payment_receipt: [
    "الفاتورة وإيصال الدفع",
    "Invoice and Payment Receipt",
  ],
  template_ds_org_door_signs: [
    "لوحات أبواب اللجان وإرشادات الجلوس",
    "Committee Door and Seating Signs",
  ],
  template_ds_org_id_badges: [
    "بطاقات الطلاب والموظفين وأرقام الجلوس",
    "Student, Seating and Staff ID Cards",
  ],
  template_element_barcode: ["باركود", "Barcode"],
  template_element_circle: ["دائرة", "Circle"],
  template_element_divider: ["فاصل", "Divider"],
  template_element_frame: ["إطار", "Frame"],
  template_element_image: ["صورة", "Image"],
  template_element_qrcode: ["رمز QR", "QR Code"],
  template_element_rect: ["مستطيل", "Rectangle"],
  template_element_table: ["جدول", "Table"],
  template_element_text: ["نص", "Text"],
  template_export_json: ["تصدير القالب (JSON)", "Export template (JSON)"],
  template_history_commands: ["أوامر", "commands"],
  template_history_empty: ["لا يوجد سجل أوامر بعد", "No command history yet"],
  template_history_initial: ["الحالة الأصلية", "Initial State"],
  template_history_redo: ["إعادة", "Redo"],
  template_history_undo: ["تراجع", "Undo"],
  template_import_failed: [
    "تعذر قراءة ملف القالب",
    "Failed to read template file",
  ],
  template_import_json: ["استيراد قالب (JSON)", "Import template (JSON)"],
  template_import_success: [
    "تم استيراد القالب بنجاح",
    "Template imported successfully",
  ],
  template_inspector_add_column: ["إضافة عمود", "Add column"],
  template_inspector_add_dynamic_slot: ["منطقة ديناميكية", "Dynamic region"],
  template_inspector_align_items: ["محاذاة العناصر", "Align items"],
  template_inspector_alignment: ["المحاذاة", "Alignment"],
  template_inspector_alt_row_background: [
    "خلفية الصفوف المتناوبة",
    "Alternating row background",
  ],
  template_inspector_approved_certificate_preset: [
    "نموذج الشهادة المعتمدة",
    "Approved certificate preset",
  ],
  template_inspector_arabic_heading: ["العنوان العربي", "Arabic heading"],
  template_inspector_ascending: ["تصاعدي", "Ascending"],
  template_inspector_automatic: ["تلقائي", "Automatic"],
  template_inspector_automatic_columns: ["الأعمدة التلقائية:", "Auto columns:"],
  template_inspector_average: ["متوسط", "Average"],
  template_inspector_background: ["خلفية", "Background"],
  template_inspector_background_color: ["لون الخلفية", "Background color"],
  template_inspector_beginning: ["البداية", "Beginning"],
  template_inspector_bold: ["عريض", "Bold"],
  template_inspector_border_color: ["لون الحدود", "Border color"],
  template_inspector_border_width: ["سمك الإطار", "Border width"],
  template_inspector_border_width_label: ["سمك الإطار:", "Border width:"],
  template_inspector_center: ["الوسط", "Center"],
  template_inspector_code_data: ["بيانات الرمز", "Code data"],
  template_inspector_code_text_size: ["حجم نص الرمز", "Code text size"],
  template_inspector_color: ["اللون", "Color"],
  template_inspector_column_count: ["عدد الأعمدة", "Column count"],
  template_inspector_column_display: ["عرض الأعمدة", "Display columns"],
  template_inspector_column_format: ["صيغة العرض", "Display format"],
  template_inspector_column_gap: ["فجوة الأعمدة", "Column gap"],
  template_inspector_columns: ["الأعمدة", "Columns"],
  template_inspector_columns_example: [
    "الأعمدة (مثل 1fr, 2fr)",
    "Columns (e.g. 1fr, 2fr)",
  ],
  template_inspector_component_id: ["معرّف المكوّن", "Component ID"],
  template_inspector_content: ["المحتوى", "Content"],
  template_inspector_content_font_size: ["حجم خط المحتوى", "Content font size"],
  template_inspector_content_font_weight: [
    "سماكة خط المحتوى",
    "Content font weight",
  ],
  template_inspector_content_overflow: ["تجاوز المحتوى", "Content overflow"],
  template_inspector_content_text_color: [
    "لون نص المحتوى",
    "Content text color",
  ],
  template_inspector_corner_radius: ["انحناء الزوايا", "Corner radius"],
  template_inspector_corner_radius_label: ["انحناء الزوايا:", "Corner radius:"],
  template_inspector_count: ["عدد", "Count"],
  template_inspector_custom_image: ["صورة مخصصة", "Custom image"],
  template_inspector_dashed: ["متقطع", "Dashed"],
  template_inspector_data_display: ["البيانات والعرض", "Data and display"],
  template_inspector_data_or_link: ["البيانات / الرابط:", "Data / link:"],
  template_inspector_data_source: ["مصدر البيانات", "Data source"],
  template_inspector_default_value: ["القيمة الافتراضية", "Default value"],
  template_inspector_delete_element: ["حذف العنصر", "Delete element"],
  template_inspector_descending: ["تنازلي", "Descending"],
  template_inspector_direction: ["الاتجاه", "Direction"],
  template_inspector_display_condition: ["شرط العرض", "Display condition"],
  template_inspector_distribute: ["توزيع", "Distribute"],
  template_inspector_distribute_column_widths_equally: [
    "توزيع عرض الأعمدة بالتساوي",
    "Distribute column widths equally",
  ],
  template_inspector_distribute_equally: ["توزيع متساوٍ", "Distribute equally"],
  template_inspector_dotted: ["منقط", "Dotted"],
  template_inspector_duplicate_element: ["تكرار", "Duplicate"],
  template_inspector_dynamic_columns: [
    "ربط أعمدة التقييم تلقائياً",
    "Auto-Bind Evaluation Columns",
  ],
  template_inspector_dynamic_columns_desc: [
    "تحديد الأعمدة حسب نوع المؤسسة ونظام التقييم",
    "Determine columns from institution type and grading mode",
  ],
  template_inspector_dynamic_columns_region_count: [
    "منطقة الأعمدة الديناميكية (×{count})",
    "Dynamic columns region (×{count})",
  ],
  template_inspector_dynamic_slot_add_help: [
    "أضف منطقة ديناميكية لتحديد موضع الأعمدة وعرضها.",
    "Add a dynamic region to set the position and width of its columns.",
  ],
  template_inspector_dynamic_slot_move_help: [
    "حرّك «منطقة الأعمدة الديناميكية» في القائمة لتحديد موضعها وميزانية عرضها.",
    "Move the “Dynamic columns region” in the list to set its position and width budget.",
  ],
  template_inspector_editor_properties: ["خصائص المحرر", "Editor properties"],
  template_inspector_element_details: ["بيانات العنصر", "Element details"],
  template_inspector_element_properties: ["خصائص العنصر", "Element properties"],
  template_inspector_ellipsis: ["علامة الحذف", "Ellipsis"],
  template_inspector_empty_list_message: [
    "رسالة القائمة الفارغة",
    "Empty list message",
  ],
  template_inspector_empty_table_placeholder: [
    "جدول بدون أعمدة (انقر لإضافة أعمدة في لوحة الخصائص)",
    "Table without columns (click to add columns in the properties panel)",
  ],
  template_inspector_end: ["النهاية", "End"],
  template_inspector_english_heading: ["العنوان الإنجليزي", "English heading"],
  template_inspector_equal_spacing: ["مسافات متساوية", "Equal spacing"],
  template_inspector_error_correction: ["تصحيح الخطأ", "Error correction"],
  template_inspector_field: ["الحقل", "Field"],
  template_inspector_fill_and_border: ["التعبئة والحدود", "Fill and border"],
  template_inspector_fill_color: ["لون التعبئة (Fill):", "Fill color (Fill):"],
  template_inspector_filter_condition: ["شرط التصفية", "Filter condition"],
  template_inspector_fit_contain: ["احتواء", "Contain"],
  template_inspector_fit_cover: ["ملء", "Cover"],
  template_inspector_fit_fill: ["تمديد", "Stretch"],
  template_inspector_fit_original: ["أصلية", "Original size"],
  template_inspector_fit_to_bounds: [
    "احتواء الجدول في صفحة واحدة",
    "Fit Table on Single Page",
  ],
  template_inspector_fit_to_bounds_desc: [
    "ضبط ارتفاع الصفوف وحجم الخط تلقائياً عند زيادة المواد",
    "Adjust row height and font size to stay within table bounds",
  ],
  template_inspector_font_family_label: ["نوع الخط:", "Font family:"],
  template_inspector_font_size: ["حجم الخط", "Font size"],
  template_inspector_font_size_label: ["حجم الخط:", "Font size:"],
  template_inspector_font_style: ["نمط الخط", "Font style"],
  template_inspector_font_weight: ["سماكة الخط", "Font weight"],
  template_inspector_foreground: ["أمامية", "Foreground"],
  template_inspector_format: ["الصيغة", "Format"],
  template_inspector_formatting: ["التنسيق", "Formatting"],
  template_inspector_general: ["عام", "General"],
  template_inspector_good: ["جيد", "Good"],
  template_inspector_grand_total_row: ["صف المجموع العام", "Grand total row"],
  template_inspector_grid: ["شبكة", "Grid"],
  template_inspector_grid_lines: ["خطوط الشبكة", "Grid lines"],
  template_inspector_header_alignment: ["محاذاة العنوان", "Header alignment"],
  template_inspector_header_background: ["خلفية الترويسة", "Header background"],
  template_inspector_header_height: ["ارتفاع الترويسة", "Header height"],
  template_inspector_heading_font_size: ["حجم خط العنوان", "Heading font size"],
  template_inspector_heading_font_weight: [
    "سماكة خط العنوان",
    "Heading font weight",
  ],
  template_inspector_height: ["الارتفاع", "Height"],
  template_inspector_hide: ["إخفاء", "Hide"],
  template_inspector_hide_properties: ["إخفاء الخصائص", "Hide properties"],
  template_inspector_high: ["عالٍ", "High"],
  template_inspector_image: ["الصورة", "Image"],
  template_inspector_image_fit: ["طريقة الملاءمة", "Image fit"],
  template_inspector_image_id: ["معرّف الصورة", "Image ID"],
  template_inspector_image_layer: ["طبقة الصورة", "Image layer"],
  template_inspector_image_media_library: [
    "صورة مرتبطة بمكتبة الوسائط",
    "Image linked to media library",
  ],
  template_inspector_image_source_expression: [
    "تعبير مصدر الصورة",
    "Image source expression",
  ],
  template_inspector_image_upload_failed: [
    "تعذر رفع الصورة.",
    "Could not upload the image.",
  ],
  template_inspector_index_name: ["اسم الفهرس", "Index name"],
  template_inspector_inherit: ["افتراضي (موروث)", "Inherit"],
  template_inspector_inner_padding: ["الحشو الداخلي", "Inner padding"],
  template_inspector_italic: ["مائل", "Italic"],
  template_inspector_item_name: ["اسم العنصر", "Item name"],
  template_inspector_item_spacing: [
    "المسافة بين العناصر",
    "Spacing between items",
  ],
  template_inspector_justify: ["ضبط", "Justify"],
  template_inspector_label: ["تسمية", "Label"],
  template_inspector_layer_name: ["اسم الطبقة", "Layer name"],
  template_inspector_layout_direction: ["اتجاه التخطيط", "Layout direction"],
  template_inspector_left: ["يسار", "Left"],
  template_inspector_left_to_right: ["يسار إلى يمين", "Left to right"],
  template_inspector_length: ["الطول", "Length"],
  template_inspector_letter_case: ["حالة الأحرف", "Letter case"],
  template_inspector_letter_spacing: ["تباعد الأحرف", "Letter spacing"],
  template_inspector_light: ["خفيف", "Light"],
  template_inspector_line_height: ["ارتفاع السطر", "Line height"],
  template_inspector_line_through: ["يتوسطه خط", "Strikethrough"],
  template_inspector_lock_element: ["قفل العنصر", "Lock element"],
  template_inspector_logo_reference: ["مرجع الشعار", "Logo reference"],
  template_inspector_logo_size_percent: ["حجم الشعار %", "Logo size %"],
  template_inspector_low: ["منخفض", "Low"],
  template_inspector_lowercase: ["صغيرة", "Lowercase"],
  template_inspector_ltr: ["LTR (من اليسار إلى اليمين)", "LTR (left to right)"],
  template_inspector_max: ["الأعلى", "Maximum"],
  template_inspector_max_lines: ["أقصى عدد أسطر", "Maximum lines"],
  template_inspector_maximum_limit: ["الحد الأقصى", "Maximum limit"],
  template_inspector_media_file_id_placeholder: [
    "معرّف ملف من الوسائط",
    "Media file ID",
  ],
  template_inspector_medium: ["متوسط", "Medium"],
  template_inspector_min: ["الأدنى", "Minimum"],
  template_inspector_module_width: ["عرض الوحدة", "Module width"],
  template_inspector_move_down: ["تحريك لأسفل", "Move down"],
  template_inspector_move_up: ["تحريك لأعلى", "Move up"],
  template_inspector_none: ["بدون", "None"],
  template_inspector_normal: ["عادي", "Normal"],
  template_inspector_opacity: ["الشفافية", "Opacity"],
  template_inspector_optional_rows: ["الصفوف (اختياري)", "Rows (optional)"],
  template_inspector_outer_border: ["إطار خارجي", "Outer border"],
  template_inspector_page_break_print_hint: [
    "يفرض هذا العنصر بدء صفحة جديدة عند الطباعة.",
    "This element forces a new page when printing.",
  ],
  template_inspector_page_number_format: [
    "تنسيق رقم الصفحة",
    "Page number format",
  ],
  template_inspector_page_properties: ["خصائص الصفحة", "Page properties"],
  template_inspector_page_setup: ["إعداد الصفحة", "Page setup"],
  template_inspector_position_size: ["الموضع والحجم", "Position and size"],
  template_inspector_preset_minimal: ["بسيط", "Minimal"],
  template_inspector_preset_modern: ["عصري", "Modern"],
  template_inspector_preset_official: ["رسمي", "Official"],
  template_inspector_preset_striped: ["مخطط", "Striped"],
  template_inspector_preview_columns: [
    "أعمدة المعاينة (للتجربة)",
    "Preview columns (for testing)",
  ],
  template_inspector_quiet_zone: ["منطقة هادئة", "Quiet zone"],
  template_inspector_repeat_direction: ["اتجاه التكرار", "Repeat direction"],
  template_inspector_repeat_source: ["مصدر التكرار", "Repeat source"],
  template_inspector_replace_image: ["استبدال", "Replace"],
  template_inspector_replace_missing_id: [
    "تعذر استبدال الصورة: لم يُرجع الخادم معرّف الملف.",
    "The server did not return a file ID, so the image could not be replaced.",
  ],
  template_inspector_replace_success: [
    "تم استبدال الصورة بنجاح.",
    "Image replaced successfully.",
  ],
  template_inspector_replacing_image: ["جارٍ الاستبدال...", "Replacing..."],
  template_inspector_resize_panel: [
    "تغيير عرض لوحة الخصائص",
    "Resize the properties panel",
  ],
  template_inspector_right: ["يمين", "Right"],
  template_inspector_right_to_left: ["يمين إلى يسار", "Right to left"],
  template_inspector_rotation: ["الدوران°", "Rotation°"],
  template_inspector_row_background: ["خلفية الصفوف", "Row background"],
  template_inspector_row_gap: ["فجوة الصفوف", "Row gap"],
  template_inspector_row_height: ["ارتفاع الصف", "Row height"],
  template_inspector_rtl: ["RTL (من اليمين إلى اليسار)", "RTL (right to left)"],
  template_inspector_select_element_hint: [
    "حدد عنصرًا لعرض خصائصه.",
    "Select an element to view its properties.",
  ],
  template_inspector_selected_width: ["العرض المحدد:", "Selected width:"],
  template_inspector_shape_circle: ["دائرة", "Circle"],
  template_inspector_shape_ellipse: ["قطع ناقص", "Ellipse"],
  template_inspector_shape_line: ["خط", "Line"],
  template_inspector_shape_properties: ["خصائص الشكل", "Shape properties"],
  template_inspector_shape_rectangle: ["مستطيل", "Rectangle"],
  template_inspector_shape_rounded_rectangle: [
    "مستطيل بزوايا مستديرة",
    "Rounded rectangle",
  ],
  template_inspector_shape_type: ["نوع الشكل", "Shape type"],
  template_inspector_show_data_below_symbol: [
    "إظهار البيانات أسفل الرمز",
    "Show data below symbol",
  ],
  template_inspector_show_element: ["إظهار العنصر", "Show element"],
  template_inspector_show_header: ["إظهار الترويسة", "Show header"],
  template_inspector_show_page_number: ["إظهار رقم الصفحة", "Show page number"],
  template_inspector_show_properties: ["إظهار الخصائص", "Show properties"],
  template_inspector_size: ["الحجم", "Size"],
  template_inspector_solid: ["متصل", "Solid"],
  template_inspector_sort_by: ["ترتيب حسب", "Sort by"],
  template_inspector_sort_direction: ["اتجاه الترتيب", "Sort direction"],
  template_inspector_spacing: ["المسافة", "Spacing"],
  template_inspector_start: ["بداية", "Start"],
  template_inspector_stretch: ["تمديد", "Stretch"],
  template_inspector_stroke_color: [
    "لون الإطار (Stroke):",
    "Stroke color (Stroke):",
  ],
  template_inspector_style: ["النمط", "Style"],
  template_inspector_subject: ["المادة", "Subject"],
  template_inspector_sum: ["مجموع", "Sum"],
  template_inspector_symbol_color: ["لون الرمز", "Symbol color"],
  template_inspector_symbol_height: ["ارتفاع الرمز", "Symbol height"],
  template_inspector_table: ["الجدول", "Table"],
  template_inspector_table_direction: ["اتجاه الجدول:", "Table direction:"],
  template_inspector_table_presets: ["أنماط جاهزة للجدول", "Table presets"],
  template_inspector_table_settings: ["إعدادات الجدول", "Table settings"],
  template_inspector_text_alignment: ["محاذاة النص", "Text alignment"],
  template_inspector_text_color: ["لون النص", "Text color"],
  template_inspector_text_color_label: ["لون النص:", "Text color:"],
  template_inspector_text_decoration: ["زخرفة النص", "Text decoration"],
  template_inspector_text_direction: ["اتجاه النص", "Text direction"],
  template_inspector_text_expression_placeholder: [
    "اكتب النص أو التعبير (مثل: {{student_name}})",
    "Enter text or an expression (for example: {{student_name}})",
  ],
  template_inspector_text_properties: ["خصائص النص", "Text properties"],
  template_inspector_thickness: ["السماكة", "Thickness"],
  template_inspector_total: ["المجموع", "Total"],
  template_inspector_total_label: ["المجموع", "Total"],
  template_inspector_unchanged_case: ["كما هي", "As is"],
  template_inspector_underline: ["تسطير", "Underline"],
  template_inspector_unit_mm: ["ملم", "mm"],
  template_inspector_update_failed: [
    "تعذر تحديث الصورة في المحرر.",
    "Could not update the image in the editor.",
  ],
  template_inspector_uppercase: ["كبيرة", "Uppercase"],
  template_inspector_visible: ["ظاهر", "Visible"],
  template_inspector_watermark_text: ["نص العلامة", "Watermark text"],
  template_inspector_watermark_type: ["نوع العلامة", "Watermark type"],
  template_inspector_width: ["العرض", "Width"],
  template_inspector_width_budget: ["ميزانية العرض", "Width budget"],
  template_inspector_wrap_items: ["التفاف العناصر", "Wrap items"],
  template_inspector_yemeni_certificate_preset_title: [
    "تطبيق هيكل أعمدة شهادة الدرجات اليمنية المعتمدة",
    "Apply the approved Yemeni grade certificate column layout",
  ],
  template_label_doc_type: ["نوع المستند / المستند", "Document Type"],
  template_label_entity: ["نوع السجل / Entity", "Entity"],
  template_label_name_ar: ["اسم القالب بالعربية", "Template Name (AR)"],
  template_label_name_en: [
    "اسم القالب بالإنجليزية (الاسم EN)",
    "Template Name (EN)",
  ],
  template_load_more: ["تحميل المزيد", "Load More"],
  template_loading: ["جارٍ التحميل...", "Loading..."],
  template_margin_bottom: ["أسفل", "Bottom"],
  template_margin_left: ["يسار", "Left"],
  template_margin_right: ["يمين", "Right"],
  template_margin_top: ["أعلى", "Top"],
  template_msg_drag_asset: [
    "اسحب الأصل إلى اللوحة لإنشاء عنصر صورة",
    "Drag the asset to the canvas to create an image element",
  ],
  template_msg_drag_element: [
    "اسحب العنصر إلى اللوحة لإضافته",
    "Drag the element to the canvas to add it",
  ],
  template_msg_drag_text: [
    "اضغط لإضافة أو اسحب إلى اللوحة",
    "Click to add or drag to the canvas",
  ],
  template_msg_empty_page: [
    "المستوى الدراسيحة فارغة — استخدم شريط الأدوات لإضافة عناصر",
    "The page is empty — use the toolbar to add elements",
  ],
  template_msg_no_assets: [
    "لا توجد أصول — أضف صوراً وشعارات",
    "No assets available — Add images and logos",
  ],
  template_msg_no_results: ["لا توجد نتائج", "No results found"],
  template_msg_no_vars: [
    "لا توجد متغيرات — أضف متغيرات لربطها بالعناصر",
    "No variables available — add variables to link them to elements",
  ],
  template_msg_var_drag: [
    "اسحب المتغير إلى عنصر نص — أو اضغط + لإدراجه في العنصر المحدد",
    "Drag the variable to a text element — or press + to insert it into the selected element",
  ],
  template_orientation_horz: ["أفقي", "Horizontal"],
  template_orientation_vert: ["عمودي", "Vertical"],
  template_page_add: ["صفحة جديدة", "Add Page"],
  template_page_add_tooltip: ["إضافة صفحة جديدة", "Add new page"],
  template_page_delete: ["حذف الصفحة", "Delete page"],
  template_page_duplicate: ["تكرار الصفحة", "Duplicate page"],
  template_page_move_next: ["نقل للأمام", "Move next"],
  template_page_move_prev: ["نقل للخلف", "Move previous"],
  template_page_number: ["صفحة {num}", "Page {num}"],
  template_page_reorder: ["إعادة ترتيب الصفحات", "Reorder pages"],
  template_pages_count: ["{count} صفحات", "{count} pages"],
  template_panel_history: ["السجل", "History"],
  template_panel_layers: ["الطبقات", "Layers"],
  template_panel_variables: ["المتغيرات", "المتغيرات"],
  template_placeholder_name_ar: ["مثال: شهادة طالب", "مثال: شهادة طالب"],
  template_placeholder_name_en: [
    "مثال: الطالب الشهادة",
    "e.g. Student Certificate",
  ],
  template_preview_sample_data: [
    "معاينة PDF ببيانات تجريبية",
    "PDF preview with sample data",
  ],
  template_prop_border: ["حدود", "Border"],
  template_prop_corners: ["زوايا", "Corners"],
  template_prop_custom_dims: ["أبعاد مخصصة (مم)", "Custom Dimensions (mm)"],
  template_prop_data: ["البيانات", "Data"],
  template_prop_fill: ["تعبئة", "Fill"],
  template_prop_fit: ["ملاءمة", "Fit"],
  template_prop_format: ["الصيغة", "Format"],
  template_prop_height: ["ارتفاع", "Height"],
  template_prop_margins: ["الهوامش (مم)", "Margins (mm)"],
  template_prop_page_orientation: ["الاتجاه", "Page Orientation"],
  template_prop_page_size: ["حجم المستوى الدراسيحة", "Page Size"],
  template_prop_width: ["عرض", "Width"],
  template_remove_background: ["إزالة خلفية الصفحة", "Remove page background"],
  template_schema_academic_group: [
    "البيانات الأكاديمية والدرجات",
    "Academic and grade data",
  ],
  template_schema_academic_rank: ["الترتيب الأكاديمي", "Academic rank"],
  template_schema_academic_status_decision: [
    "الحالة والقرار الأكاديمي",
    "Academic status and decision",
  ],
  template_schema_academic_year: ["العام الدراسي", "Academic year"],
  template_schema_amount_numeric: ["المبلغ رقماً", "Amount in numerals"],
  template_schema_amount_words: ["المبلغ كتابة", "Amount in words"],
  template_schema_annual_total: [
    "المجموع السنوي العام",
    "Overall annual total",
  ],
  template_schema_birth_date: ["تاريخ الميلاد", "Date of birth"],
  template_schema_birth_place: ["مكان الميلاد", "Place of birth"],
  template_schema_cashier_name: ["أمين الصندوق", "Cashier"],
  template_schema_checkout_url: [
    "رابط الدفع الإلكتروني",
    "Online payment link",
  ],
  template_schema_class_rank: ["الترتيب على الصف", "Class rank"],
  template_schema_class_teacher: ["مربي الصف", "Homeroom teacher"],
  template_schema_committee_student_count: [
    "إجمالي الطلاب باللجنة",
    "Total students in committee",
  ],
  template_schema_country_name: ["اسم الدولة", "Country name"],
  template_schema_cumulative_grade: ["التقدير التراكمي", "Cumulative grade"],
  template_schema_cumulative_percentage: [
    "المعدل التراكمي / النسبة المئوية",
    "Cumulative average / percentage",
  ],
  template_schema_currency: ["العملة", "Currency"],
  template_schema_current_time: ["الوقت الحالي", "Current time"],
  template_schema_current_year: ["السنة الحالية", "Current year"],
  template_schema_department: ["القسم / الإدارة", "Department"],
  template_schema_description: ["البيان", "Description"],
  template_schema_desk_number: ["رقم المقعد", "Desk number"],
  template_schema_employee_group: [
    "بيانات الموظف والكادر",
    "Employee and staff data",
  ],
  template_schema_employee_name: ["اسم الموظف", "Employee name"],
  template_schema_employee_number: ["الرقم الوظيفي", "Employee number"],
  template_schema_exam_date_time: ["تاريخ ووقت الاختبار", "Exam date and time"],
  template_schema_exam_group: [
    "بيانات الامتحانات واللجان",
    "Examination and committee data",
  ],
  template_schema_exam_hall: [
    "قاعة الاختبار / مقر اللجنة",
    "Exam hall / committee venue",
  ],
  template_schema_exam_session_name: [
    "اسم الدورة الاختبارية",
    "Exam session name",
  ],
  template_schema_final_result: ["النتيجة النهائية", "Final result"],
  template_schema_grace_marks: ["درجات الرأفة", "Grace marks"],
  template_schema_guardian_name: ["اسم ولي الأمر", "Guardian name"],
  template_schema_issued_date: [
    "تاريخ الإصدار والطباعة",
    "Issue and print date",
  ],
  template_schema_job_title: ["المسمى الوظيفي", "Job title"],
  template_schema_maximum_score: [
    "النهاية الكبرى العامة",
    "Overall maximum score",
  ],
  template_schema_minimum_score: [
    "النهاية الصغرى العامة",
    "Overall minimum score",
  ],
  template_schema_ministry_emblem: [
    "شعار الوزارة أو الجمهورية",
    "Ministry or republic emblem",
  ],
  template_schema_ministry_name: ["اسم الوزارة", "Ministry name"],
  template_schema_nationality: ["الجنسية", "Nationality"],
  template_schema_official_seat_number: [
    "رقم الجلوس الرسمي",
    "Official seat number",
  ],
  template_schema_org_address: ["عنوان المؤسسة", "Organization address"],
  template_schema_org_email: [
    "البريد الإلكتروني للمؤسسة",
    "Organization email",
  ],
  template_schema_org_primary_color: [
    "لون المؤسسة الأساسي",
    "Organization primary color",
  ],
  template_schema_org_tax_id: ["الرقم الضريبي", "Tax ID"],
  template_schema_organization_group: [
    "بيانات المنشأة والوزارة",
    "Organization and ministry data",
  ],
  template_schema_organization_logo: ["شعار المنشأة", "Organization logo"],
  template_schema_organization_name_ar: [
    "اسم المنشأة التعليمية (عربي)",
    "Organization name (Arabic)",
  ],
  template_schema_organization_name_en: [
    "اسم المنشأة التعليمية (English)",
    "Organization name (English)",
  ],
  template_schema_original_score: [
    "الدرجة الأصلية قبل الرأفة",
    "Original score",
  ],
  template_schema_overall_grade: ["التقدير العام", "Overall grade"],
  template_schema_overall_percentage: [
    "النسبة المئوية العامة",
    "Overall percentage",
  ],
  template_schema_payer_phone: ["هاتف الدافع", "Payer phone"],
  template_schema_payer_recipient: [
    "اسم الدافع / المستلم منه",
    "Payer / recipient name",
  ],
  template_schema_payment_method: ["طريقة الدفع", "Payment method"],
  template_schema_principal_name: ["مدير المدرسة", "School principal"],
  template_schema_receipt_date: ["تاريخ السند", "Receipt date"],
  template_schema_receipt_group: [
    "بيانات السندات المالية",
    "Financial receipt data",
  ],
  template_schema_receipt_number: ["رقم السند", "Receipt number"],
  template_schema_reference_number: ["رقم المرجع", "Reference number"],
  template_schema_region_name: [
    "المكتب / المحافظة / المديرية",
    "Office / governorate / district",
  ],
  template_schema_report_group: [
    "بيانات التقرير والاعتماد",
    "Report and certification data",
  ],
  template_schema_report_period: [
    "فترة التقرير / الفصل الدراسي",
    "Report period / term",
  ],
  template_schema_resit_round: [
    "الدور الثاني / أكتوبر",
    "Resit / October round",
  ],
  template_schema_student_class_section: ["الصف والشعبة", "Grade and section"],
  template_schema_student_full_name: [
    "اسم الطالب الرباعي",
    "Student full name",
  ],
  template_schema_student_grade_level: ["المرحلة الدراسية", "Education level"],
  template_schema_student_group: ["بيانات الطالب", "Student data"],
  template_schema_student_name: ["اسم الطالب", "Student name"],
  template_schema_student_national_id: [
    "رقم الهوية / الإقامة",
    "National ID / residency number",
  ],
  template_schema_student_number: ["الرقم الأكاديمي", "Academic number"],
  template_schema_student_seat_number: ["رقم الجلوس", "Seat number"],
  template_schema_subject_name: ["المادة الدراسية", "Subject"],
  template_schema_subjects_grades_table: [
    "جدول المواد والدرجات",
    "Subjects and grades table",
  ],
  template_schema_summary_group: [
    "ملخص النتيجة والإحصائيات",
    "Result summary and statistics",
  ],
  template_schema_system_group: ["النظام والصفحات", "System and pages"],
  template_schema_total_score: ["مجموع الدرجات المحصلة", "Total score earned"],
  template_schema_treasury_account: ["الصندوق / الحساب", "Treasury / account"],
  template_schema_verification_qr: [
    "رابط التحقق الرقمي QR",
    "Digital verification QR link",
  ],
  template_schema_voucher_beneficiary: [
    "المستفيد / الحساب المدين",
    "Beneficiary / debit account",
  ],
  template_schema_voucher_group: [
    "السندات والقيود",
    "Vouchers and journal entries",
  ],
  template_schema_voucher_source: [
    "الصندوق / الحساب الدائن",
    "Treasury / credit account",
  ],
  template_schema_voucher_status: ["حالة السند", "Voucher status"],
  template_schema_zatca_qr: ["رمز ZATCA QR", "ZATCA QR code"],
  template_search_elements: ["ابحث في العناصر...", "Search elements..."],
  template_search_placeholder: ["بحث...", "Search..."],
  template_set_as_background: ["تعيين كخلفية للصفحة", "Set as page background"],
  template_share_copy_link: ["نسخ رابط القالب", "Copy template link"],
  template_share_link_copied: ["تم نسخ رابط القالب", "Template link copied"],
  template_table_col1: ["عمود 1", "Column 1"],
  template_table_col2: ["عمود 2", "Column 2"],
  template_table_filter: ["تصفية الصفوف", "Row Filter"],
  template_table_group_by: ["التجميع حسب", "Group By"],
  template_table_repeat_header: ["تكرار الرأس", "Repeat Header"],
  template_table_sort_asc: ["تصاعدي", "Ascending"],
  template_table_sort_by: ["الترتيب حسب", "Sort By"],
  template_table_sort_desc: ["تنازلي", "Descending"],
  template_table_sort_dir: ["اتجاه الترتيب", "Sort Direction"],
  template_table_subtotals: ["المجاميع الفرعية", "Subtotals"],
  template_text_new: ["نص جديد", "New Text"],
  template_title_assets: ["الأصول", "Assets"],
  template_tooltip_back: ["رجوع", "Back"],
  template_tooltip_bring_forward: ["للأمام", "Bring Forward"],
  template_tooltip_copy_tag: ["نسخ الوسم", "Copy variable tag"],
  template_tooltip_delete: ["حذف", "Delete"],
  template_tooltip_disable_snap: ["إيقاف الالتصاق", "Disable Snap"],
  template_tooltip_duplicate: ["تكرار", "Duplicate"],
  template_tooltip_enable_snap: ["تفعيل الالتصاق", "Enable Snap"],
  template_tooltip_grid: ["الشبكة", "Grid"],
  template_tooltip_insert_var: [
    "إدراج في النص المحدد",
    "Insert into selected text",
  ],
  template_tooltip_lock: ["إغلاق", "Lock"],
  template_tooltip_redo: ["إعادة (Ctrl+Y)", "Redo (Ctrl+Y)"],
  template_tooltip_rulers: ["المساطر", "Rulers"],
  template_tooltip_send_backward: ["للخلف", "Send Backward"],
  template_tooltip_snap: ["الالتصاق", "Snap"],
  template_tooltip_undo: ["تراجع (Ctrl+Z)", "Undo (Ctrl+Z)"],
  template_tooltip_unlock: ["فتح الإغلاق", "Unlock"],
  template_tooltip_zoom_in: ["تكبير", "Zoom In"],
  template_tooltip_zoom_out: ["تصغير", "Zoom Out"],
  template_var_name: ["اسم المتغير", "Variable Name"],
  template_var_source: ["المصدر", "Source"],
  template_vars_cat_academic: ["الأكاديمي", "Academic"],
  template_vars_cat_all: ["الكل", "All"],
  template_vars_cat_finance: ["المالية", "Finance"],
  template_vars_cat_org: ["المؤسسة", "Organization"],
  template_vars_cat_report: ["التقرير", "Report"],
  template_vars_cat_template: ["القالب", "Template"],
  template_versions_current: ["الحالي", "Current"],
  template_versions_empty: [
    "لا توجد إصدارات محفوظة بعد.",
    "No saved versions yet.",
  ],
  template_versions_publish_new: ["نشر إصدار", "Publish version"],
  template_versions_published: [
    "تم نشر إصدار جديد من القالب.",
    "Published new template version.",
  ],
  template_versions_published_badge: ["منشور", "Published"],
  template_versions_restore: ["استرجاع", "Restore"],
  template_versions_restored: [
    "تم استرجاع القالب إلى الإصدار v{version}.",
    "Restored template to version v{version}.",
  ],
  template_versions_title: ["سجل الإصدارات", "Version History"],
  template_zoom_fit: ["ملاءمة الصفحة لمساحة التصميم", "Fit page to canvas"],
  template_zoom_level: ["مستوى التكبير", "Zoom level"],
  templates_selected_items: ["عناصر محددة", " Selected items"],
  ui_copy_student_profile_photo_de522661: [
    "الصورة الشخصية للطالب",
    "Student Profile Photo",
  ],
  ui_copy_template_saved_successfully_299be978: [
    "تم حفظ القالب بنجاح",
    "Template saved successfully",
  ],
};

function formatMsg(key: string, params?: Record<string, unknown>): string {
  const pair = DICT[key];
  let text = pair ? (getLocale() === "ar" ? pair[0] : pair[1]) : key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.replaceAll(`{${k}}`, String(v ?? ""));
    }
  }
  return text;
}

export const bilingual_entry_failure = (params?: Record<string, unknown>) =>
  formatMsg("bilingual_entry_failure", params);
export const bilingual_entry_loading = (params?: Record<string, unknown>) =>
  formatMsg("bilingual_entry_loading", params);
export const common_action_cancel = (params?: Record<string, unknown>) =>
  formatMsg("common_action_cancel", params);
export const common_action_close = (params?: Record<string, unknown>) =>
  formatMsg("common_action_close", params);
export const common_action_delete = (params?: Record<string, unknown>) =>
  formatMsg("common_action_delete", params);
export const common_action_edit = (params?: Record<string, unknown>) =>
  formatMsg("common_action_edit", params);
export const common_action_edit_simple = (params?: Record<string, unknown>) =>
  formatMsg("common_action_edit_simple", params);
export const common_action_export = (params?: Record<string, unknown>) =>
  formatMsg("common_action_export", params);
export const common_action_import = (params?: Record<string, unknown>) =>
  formatMsg("common_action_import", params);
export const common_action_share = (params?: Record<string, unknown>) =>
  formatMsg("common_action_share", params);
export const common_docs_delete_confirm = (params?: Record<string, unknown>) =>
  formatMsg("common_docs_delete_confirm", params);
export const common_error_load_overview = (params?: Record<string, unknown>) =>
  formatMsg("common_error_load_overview", params);
export const common_form_btn_create = (params?: Record<string, unknown>) =>
  formatMsg("common_form_btn_create", params);
export const common_header_search = (params?: Record<string, unknown>) =>
  formatMsg("common_header_search", params);
export const common_phase_active = (params?: Record<string, unknown>) =>
  formatMsg("common_phase_active", params);
export const common_print_multi_up_preview_loading = (
  params?: Record<string, unknown>,
) => formatMsg("common_print_multi_up_preview_loading", params);
export const common_print_sheet_badge = (params?: Record<string, unknown>) =>
  formatMsg("common_print_sheet_badge", params);
export const common_print_sheet_custom = (params?: Record<string, unknown>) =>
  formatMsg("common_print_sheet_custom", params);
export const common_print_sheet_id_card = (params?: Record<string, unknown>) =>
  formatMsg("common_print_sheet_id_card", params);
export const common_retry = (params?: Record<string, unknown>) =>
  formatMsg("common_retry", params);
export const common_state_saving = (params?: Record<string, unknown>) =>
  formatMsg("common_state_saving", params);
export const common_status_draft = (params?: Record<string, unknown>) =>
  formatMsg("common_status_draft", params);
export const common_td_back_to_editor = (params?: Record<string, unknown>) =>
  formatMsg("common_td_back_to_editor", params);
export const common_td_body = (params?: Record<string, unknown>) =>
  formatMsg("common_td_body", params);
export const common_td_body_sample = (params?: Record<string, unknown>) =>
  formatMsg("common_td_body_sample", params);
export const common_td_body_small = (params?: Record<string, unknown>) =>
  formatMsg("common_td_body_small", params);
export const common_td_body_small_sample = (params?: Record<string, unknown>) =>
  formatMsg("common_td_body_small_sample", params);
export const common_td_caption = (params?: Record<string, unknown>) =>
  formatMsg("common_td_caption", params);
export const common_td_caption_sample = (params?: Record<string, unknown>) =>
  formatMsg("common_td_caption_sample", params);
export const common_td_heading1 = (params?: Record<string, unknown>) =>
  formatMsg("common_td_heading1", params);
export const common_td_heading1_sample = (params?: Record<string, unknown>) =>
  formatMsg("common_td_heading1_sample", params);
export const common_td_heading2 = (params?: Record<string, unknown>) =>
  formatMsg("common_td_heading2", params);
export const common_td_heading2_sample = (params?: Record<string, unknown>) =>
  formatMsg("common_td_heading2_sample", params);
export const common_td_heading3 = (params?: Record<string, unknown>) =>
  formatMsg("common_td_heading3", params);
export const common_td_heading3_sample = (params?: Record<string, unknown>) =>
  formatMsg("common_td_heading3_sample", params);
export const common_td_label = (params?: Record<string, unknown>) =>
  formatMsg("common_td_label", params);
export const common_td_label_sample = (params?: Record<string, unknown>) =>
  formatMsg("common_td_label_sample", params);
export const common_td_number = (params?: Record<string, unknown>) =>
  formatMsg("common_td_number", params);
export const common_td_number_sample = (params?: Record<string, unknown>) =>
  formatMsg("common_td_number_sample", params);
export const common_td_panel_elements = (params?: Record<string, unknown>) =>
  formatMsg("common_td_panel_elements", params);
export const common_td_panel_media = (params?: Record<string, unknown>) =>
  formatMsg("common_td_panel_media", params);
export const common_td_panel_pages = (params?: Record<string, unknown>) =>
  formatMsg("common_td_panel_pages", params);
export const common_td_panel_settings = (params?: Record<string, unknown>) =>
  formatMsg("common_td_panel_settings", params);
export const common_td_panel_text = (params?: Record<string, unknown>) =>
  formatMsg("common_td_panel_text", params);
export const common_td_panel_tools = (params?: Record<string, unknown>) =>
  formatMsg("common_td_panel_tools", params);
export const common_titlebar_restore = (params?: Record<string, unknown>) =>
  formatMsg("common_titlebar_restore", params);
export const common_unassigned = (params?: Record<string, unknown>) =>
  formatMsg("common_unassigned", params);
export const common_year_status_archived = (params?: Record<string, unknown>) =>
  formatMsg("common_year_status_archived", params);
export const docforge_canvas_label = (params?: Record<string, unknown>) =>
  formatMsg("docforge_canvas_label", params);
export const settings_general_phone = (params?: Record<string, unknown>) =>
  formatMsg("settings_general_phone", params);
export const settings_general_website = (params?: Record<string, unknown>) =>
  formatMsg("settings_general_website", params);
export const settings_nav_templates = (params?: Record<string, unknown>) =>
  formatMsg("settings_nav_templates", params);
export const settings_template_marketplace_empty = (
  params?: Record<string, unknown>,
) => formatMsg("settings_template_marketplace_empty", params);
export const settings_template_marketplace_get = (
  params?: Record<string, unknown>,
) => formatMsg("settings_template_marketplace_get", params);
export const settings_template_marketplace_import_success = (
  params?: Record<string, unknown>,
) => formatMsg("settings_template_marketplace_import_success", params);
export const settings_template_marketplace_loading = (
  params?: Record<string, unknown>,
) => formatMsg("settings_template_marketplace_loading", params);
export const settings_template_marketplace_offline = (
  params?: Record<string, unknown>,
) => formatMsg("settings_template_marketplace_offline", params);
export const settings_template_marketplace_open = (
  params?: Record<string, unknown>,
) => formatMsg("settings_template_marketplace_open", params);
export const settings_template_marketplace_retry = (
  params?: Record<string, unknown>,
) => formatMsg("settings_template_marketplace_retry", params);
export const settings_template_marketplace_search = (
  params?: Record<string, unknown>,
) => formatMsg("settings_template_marketplace_search", params);
export const settings_template_marketplace_title = (
  params?: Record<string, unknown>,
) => formatMsg("settings_template_marketplace_title", params);
export const settings_templates_action_archive = (
  params?: Record<string, unknown>,
) => formatMsg("settings_templates_action_archive", params);
export const settings_templates_action_publish = (
  params?: Record<string, unknown>,
) => formatMsg("settings_templates_action_publish", params);
export const settings_templates_action_set_default = (
  params?: Record<string, unknown>,
) => formatMsg("settings_templates_action_set_default", params);
export const settings_templates_archive_success = (
  params?: Record<string, unknown>,
) => formatMsg("settings_templates_archive_success", params);
export const settings_templates_create_btn = (
  params?: Record<string, unknown>,
) => formatMsg("settings_templates_create_btn", params);
export const settings_templates_default_badge = (
  params?: Record<string, unknown>,
) => formatMsg("settings_templates_default_badge", params);
export const settings_templates_empty = (params?: Record<string, unknown>) =>
  formatMsg("settings_templates_empty", params);
export const settings_templates_empty_desc = (
  params?: Record<string, unknown>,
) => formatMsg("settings_templates_empty_desc", params);
export const settings_templates_filter_doc_all = (
  params?: Record<string, unknown>,
) => formatMsg("settings_templates_filter_doc_all", params);
export const settings_templates_filter_entity_all = (
  params?: Record<string, unknown>,
) => formatMsg("settings_templates_filter_entity_all", params);
export const settings_templates_load_error = (
  params?: Record<string, unknown>,
) => formatMsg("settings_templates_load_error", params);
export const settings_templates_no_description = (
  params?: Record<string, unknown>,
) => formatMsg("settings_templates_no_description", params);
export const settings_templates_publish_success = (
  params?: Record<string, unknown>,
) => formatMsg("settings_templates_publish_success", params);
export const settings_templates_restore_success = (
  params?: Record<string, unknown>,
) => formatMsg("settings_templates_restore_success", params);
export const settings_templates_search_placeholder = (
  params?: Record<string, unknown>,
) => formatMsg("settings_templates_search_placeholder", params);
export const settings_templates_set_default_success = (
  params?: Record<string, unknown>,
) => formatMsg("settings_templates_set_default_success", params);
export const shared_ui_add_asset = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_add_asset", params);
export const shared_ui_add_element = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_add_element", params);
export const shared_ui_add_page = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_add_page", params);
export const shared_ui_add_variable = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_add_variable", params);
export const shared_ui_bring_elements_to_front = (
  params?: Record<string, unknown>,
) => formatMsg("shared_ui_bring_elements_to_front", params);
export const shared_ui_cut_elements = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_cut_elements", params);
export const shared_ui_delete_multiple_elements = (
  params?: Record<string, unknown>,
) => formatMsg("shared_ui_delete_multiple_elements", params);
export const shared_ui_delete_template_confirmation_title = (
  params?: Record<string, unknown>,
) => formatMsg("shared_ui_delete_template_confirmation_title", params);
export const shared_ui_duplicate_element = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_duplicate_element", params);
export const shared_ui_duplicate_elements = (
  params?: Record<string, unknown>,
) => formatMsg("shared_ui_duplicate_elements", params);
export const shared_ui_editor_panels = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_editor_panels", params);
export const shared_ui_element_component = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_element_component", params);
export const shared_ui_element_conditional = (
  params?: Record<string, unknown>,
) => formatMsg("shared_ui_element_conditional", params);
export const shared_ui_element_footer = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_element_footer", params);
export const shared_ui_element_grid = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_element_grid", params);
export const shared_ui_element_header = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_element_header", params);
export const shared_ui_element_page_break = (
  params?: Record<string, unknown>,
) => formatMsg("shared_ui_element_page_break", params);
export const shared_ui_element_repeater = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_element_repeater", params);
export const shared_ui_element_spacer = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_element_spacer", params);
export const shared_ui_element_watermark = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_element_watermark", params);
export const shared_ui_fit_contain = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_fit_contain", params);
export const shared_ui_fit_cover = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_fit_cover", params);
export const shared_ui_fit_fill = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_fit_fill", params);
export const shared_ui_font = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_font", params);
export const shared_ui_move_element = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_move_element", params);
export const shared_ui_move_elements = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_move_elements", params);
export const shared_ui_multiple_changes = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_multiple_changes", params);
export const shared_ui_none = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_none", params);
export const shared_ui_page_x_of_y = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_page_x_of_y", params);
export const shared_ui_paste_elements = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_paste_elements", params);
export const shared_ui_pdf_preview = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_pdf_preview", params);
export const shared_ui_remove_element = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_remove_element", params);
export const shared_ui_remove_page = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_remove_page", params);
export const shared_ui_remove_variable = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_remove_variable", params);
export const shared_ui_resize_element = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_resize_element", params);
export const shared_ui_resize_elements = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_resize_elements", params);
export const shared_ui_send_elements_to_back = (
  params?: Record<string, unknown>,
) => formatMsg("shared_ui_send_elements_to_back", params);
export const shared_ui_system = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_system", params);
export const shared_ui_template_archive_failed = (
  params?: Record<string, unknown>,
) => formatMsg("shared_ui_template_archive_failed", params);
export const shared_ui_template_create_failed = (
  params?: Record<string, unknown>,
) => formatMsg("shared_ui_template_create_failed", params);
export const shared_ui_template_created = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_template_created", params);
export const shared_ui_template_delete_failed = (
  params?: Record<string, unknown>,
) => formatMsg("shared_ui_template_delete_failed", params);
export const shared_ui_template_deleted = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_template_deleted", params);
export const shared_ui_template_editor_initialize_failed = (
  params?: Record<string, unknown>,
) => formatMsg("shared_ui_template_editor_initialize_failed", params);
export const shared_ui_template_name_required = (
  params?: Record<string, unknown>,
) => formatMsg("shared_ui_template_name_required", params);
export const shared_ui_template_preview_failed = (
  params?: Record<string, unknown>,
) => formatMsg("shared_ui_template_preview_failed", params);
export const shared_ui_template_publish_failed = (
  params?: Record<string, unknown>,
) => formatMsg("shared_ui_template_publish_failed", params);
export const shared_ui_template_restore_failed = (
  params?: Record<string, unknown>,
) => formatMsg("shared_ui_template_restore_failed", params);
export const shared_ui_template_save_failed = (
  params?: Record<string, unknown>,
) => formatMsg("shared_ui_template_save_failed", params);
export const shared_ui_type_array = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_type_array", params);
export const shared_ui_type_boolean = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_type_boolean", params);
export const shared_ui_type_date = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_type_date", params);
export const shared_ui_type_image = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_type_image", params);
export const shared_ui_type_number = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_type_number", params);
export const shared_ui_type_string = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_type_string", params);
export const shared_ui_update_element = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_update_element", params);
export const shared_ui_update_multiple_elements = (
  params?: Record<string, unknown>,
) => formatMsg("shared_ui_update_multiple_elements", params);
export const shared_ui_update_page_setup = (params?: Record<string, unknown>) =>
  formatMsg("shared_ui_update_page_setup", params);
export const template_action_bring_to_front = (
  params?: Record<string, unknown>,
) => formatMsg("template_action_bring_to_front", params);
export const template_action_copy = (params?: Record<string, unknown>) =>
  formatMsg("template_action_copy", params);
export const template_action_cut = (params?: Record<string, unknown>) =>
  formatMsg("template_action_cut", params);
export const template_action_delete = (params?: Record<string, unknown>) =>
  formatMsg("template_action_delete", params);
export const template_action_duplicate = (params?: Record<string, unknown>) =>
  formatMsg("template_action_duplicate", params);
export const template_action_group = (params?: Record<string, unknown>) =>
  formatMsg("template_action_group", params);
export const template_action_hide = (params?: Record<string, unknown>) =>
  formatMsg("template_action_hide", params);
export const template_action_lock = (params?: Record<string, unknown>) =>
  formatMsg("template_action_lock", params);
export const template_action_paste = (params?: Record<string, unknown>) =>
  formatMsg("template_action_paste", params);
export const template_action_select_all = (params?: Record<string, unknown>) =>
  formatMsg("template_action_select_all", params);
export const template_action_send_to_back = (
  params?: Record<string, unknown>,
) => formatMsg("template_action_send_to_back", params);
export const template_action_show = (params?: Record<string, unknown>) =>
  formatMsg("template_action_show", params);
export const template_action_ungroup = (params?: Record<string, unknown>) =>
  formatMsg("template_action_ungroup", params);
export const template_action_unlock = (params?: Record<string, unknown>) =>
  formatMsg("template_action_unlock", params);
export const template_ai_apply_design = (params?: Record<string, unknown>) =>
  formatMsg("template_ai_apply_design", params);
export const template_ai_invalid_design = (params?: Record<string, unknown>) =>
  formatMsg("template_ai_invalid_design", params);
export const template_ai_no_active_editor = (
  params?: Record<string, unknown>,
) => formatMsg("template_ai_no_active_editor", params);
export const template_asset_upload_failed = (
  params?: Record<string, unknown>,
) => formatMsg("template_asset_upload_failed", params);
export const template_asset_upload_missing_id = (
  params?: Record<string, unknown>,
) => formatMsg("template_asset_upload_missing_id", params);
export const template_asset_upload_success = (
  params?: Record<string, unknown>,
) => formatMsg("template_asset_upload_success", params);
export const template_asset_uploading = (params?: Record<string, unknown>) =>
  formatMsg("template_asset_uploading", params);
export const template_auto_alignment = (params?: Record<string, unknown>) =>
  formatMsg("template_auto_alignment", params);
export const template_auto_group = (params?: Record<string, unknown>) =>
  formatMsg("template_auto_group", params);
export const template_auto_position = (params?: Record<string, unknown>) =>
  formatMsg("template_auto_position", params);
export const template_btn_add = (params?: Record<string, unknown>) =>
  formatMsg("template_btn_add", params);
export const template_btn_add_asset = (params?: Record<string, unknown>) =>
  formatMsg("template_btn_add_asset", params);
export const template_btn_add_var = (params?: Record<string, unknown>) =>
  formatMsg("template_btn_add_var", params);
export const template_btn_preview = (params?: Record<string, unknown>) =>
  formatMsg("template_btn_preview", params);
export const template_btn_save = (params?: Record<string, unknown>) =>
  formatMsg("template_btn_save", params);
export const template_card_duplicate = (params?: Record<string, unknown>) =>
  formatMsg("template_card_duplicate", params);
export const template_card_duplicated = (params?: Record<string, unknown>) =>
  formatMsg("template_card_duplicated", params);
export const template_cat_ads = (params?: Record<string, unknown>) =>
  formatMsg("template_cat_ads", params);
export const template_cat_all = (params?: Record<string, unknown>) =>
  formatMsg("template_cat_all", params);
export const template_cat_articles = (params?: Record<string, unknown>) =>
  formatMsg("template_cat_articles", params);
export const template_cat_brand = (params?: Record<string, unknown>) =>
  formatMsg("template_cat_brand", params);
export const template_cat_corporate = (params?: Record<string, unknown>) =>
  formatMsg("template_cat_corporate", params);
export const editorial_studio_new_article = (
  params?: Record<string, unknown>,
) => formatMsg("editorial_studio_new_article", params);
export const editorial_studio_manage_articles = (
  params?: Record<string, unknown>,
) => formatMsg("editorial_studio_manage_articles", params);
export const studio_header_title = (params?: Record<string, unknown>) =>
  formatMsg("studio_header_title", params);
export const studio_header_subtitle = (params?: Record<string, unknown>) =>
  formatMsg("studio_header_subtitle", params);
export const editorial_untitled = (params?: Record<string, unknown>) =>
  formatMsg("editorial_untitled", params);
export const editorial_loading = (params?: Record<string, unknown>) =>
  formatMsg("editorial_loading", params);
export const editorial_mode_write = (params?: Record<string, unknown>) =>
  formatMsg("editorial_mode_write", params);
export const editorial_mode_preview = (params?: Record<string, unknown>) =>
  formatMsg("editorial_mode_preview", params);
export const editorial_lang_ar = (params?: Record<string, unknown>) =>
  formatMsg("editorial_lang_ar", params);
export const editorial_lang_en = (params?: Record<string, unknown>) =>
  formatMsg("editorial_lang_en", params);
export const editorial_btn_save = (params?: Record<string, unknown>) =>
  formatMsg("editorial_btn_save", params);
export const editorial_btn_publish = (params?: Record<string, unknown>) =>
  formatMsg("editorial_btn_publish", params);
export const editorial_panel_blocks = (params?: Record<string, unknown>) =>
  formatMsg("editorial_panel_blocks", params);
export const editorial_panel_media = (params?: Record<string, unknown>) =>
  formatMsg("editorial_panel_media", params);
export const editorial_panel_outline = (params?: Record<string, unknown>) =>
  formatMsg("editorial_panel_outline", params);
export const editorial_panel_seo = (params?: Record<string, unknown>) =>
  formatMsg("editorial_panel_seo", params);
export const editorial_panel_history = (params?: Record<string, unknown>) =>
  formatMsg("editorial_panel_history", params);
export const editorial_panel_blocks_title = (params?: Record<string, unknown>) =>
  formatMsg("editorial_panel_blocks_title", params);
export const editorial_panel_media_title = (params?: Record<string, unknown>) =>
  formatMsg("editorial_panel_media_title", params);
export const editorial_panel_outline_title = (
  params?: Record<string, unknown>,
) => formatMsg("editorial_panel_outline_title", params);
export const editorial_panel_seo_title = (params?: Record<string, unknown>) =>
  formatMsg("editorial_panel_seo_title", params);
export const editorial_panel_history_title = (
  params?: Record<string, unknown>,
) => formatMsg("editorial_panel_history_title", params);
export const editorial_elem_h2 = (params?: Record<string, unknown>) =>
  formatMsg("editorial_elem_h2", params);
export const editorial_elem_h3 = (params?: Record<string, unknown>) =>
  formatMsg("editorial_elem_h3", params);
export const editorial_elem_quote = (params?: Record<string, unknown>) =>
  formatMsg("editorial_elem_quote", params);
export const editorial_elem_list = (params?: Record<string, unknown>) =>
  formatMsg("editorial_elem_list", params);
export const editorial_elem_olist = (params?: Record<string, unknown>) =>
  formatMsg("editorial_elem_olist", params);
export const editorial_elem_code = (params?: Record<string, unknown>) =>
  formatMsg("editorial_elem_code", params);
export const editorial_elem_link = (params?: Record<string, unknown>) =>
  formatMsg("editorial_elem_link", params);
export const editorial_elem_divider = (params?: Record<string, unknown>) =>
  formatMsg("editorial_elem_divider", params);
export const editorial_upload_r2 = (params?: Record<string, unknown>) =>
  formatMsg("editorial_upload_r2", params);
export const editorial_uploading_r2 = (params?: Record<string, unknown>) =>
  formatMsg("editorial_uploading_r2", params);
export const editorial_upload_cover_r2 = (params?: Record<string, unknown>) =>
  formatMsg("editorial_upload_cover_r2", params);
export const editorial_replace_cover = (params?: Record<string, unknown>) =>
  formatMsg("editorial_replace_cover", params);
export const editorial_remove_cover = (params?: Record<string, unknown>) =>
  formatMsg("editorial_remove_cover", params);
export const editorial_insert_image = (params?: Record<string, unknown>) =>
  formatMsg("editorial_insert_image", params);
export const editorial_set_cover = (params?: Record<string, unknown>) =>
  formatMsg("editorial_set_cover", params);
export const editorial_title_placeholder = (params?: Record<string, unknown>) =>
  formatMsg("editorial_title_placeholder", params);
export const editorial_subtitle_placeholder = (
  params?: Record<string, unknown>,
) => formatMsg("editorial_subtitle_placeholder", params);
export const editorial_excerpt_placeholder = (
  params?: Record<string, unknown>,
) => formatMsg("editorial_excerpt_placeholder", params);
export const editorial_body_placeholder = (params?: Record<string, unknown>) =>
  formatMsg("editorial_body_placeholder", params);
export const editorial_properties_title = (params?: Record<string, unknown>) =>
  formatMsg("editorial_properties_title", params);
export const editorial_prop_slug = (params?: Record<string, unknown>) =>
  formatMsg("editorial_prop_slug", params);
export const editorial_prop_auto = (params?: Record<string, unknown>) =>
  formatMsg("editorial_prop_auto", params);
export const editorial_prop_type = (params?: Record<string, unknown>) =>
  formatMsg("editorial_prop_type", params);
export const editorial_prop_category = (params?: Record<string, unknown>) =>
  formatMsg("editorial_prop_category", params);
export const editorial_prop_status = (params?: Record<string, unknown>) =>
  formatMsg("editorial_prop_status", params);
export const editorial_prop_featured = (params?: Record<string, unknown>) =>
  formatMsg("editorial_prop_featured", params);
export const editorial_prop_product = (params?: Record<string, unknown>) =>
  formatMsg("editorial_prop_product", params);
export const editorial_prop_author = (params?: Record<string, unknown>) =>
  formatMsg("editorial_prop_author", params);
export const editorial_prop_reviewer = (params?: Record<string, unknown>) =>
  formatMsg("editorial_prop_reviewer", params);
export const editorial_prop_unassigned = (params?: Record<string, unknown>) =>
  formatMsg("editorial_prop_unassigned", params);
export const editorial_prop_tags = (params?: Record<string, unknown>) =>
  formatMsg("editorial_prop_tags", params);
export const editorial_prop_revision_note = (
  params?: Record<string, unknown>,
) => formatMsg("editorial_prop_revision_note", params);
export const editorial_prop_revision_placeholder = (
  params?: Record<string, unknown>,
) => formatMsg("editorial_prop_revision_placeholder", params);
export const editorial_seo_title_en = (params?: Record<string, unknown>) =>
  formatMsg("editorial_seo_title_en", params);
export const editorial_seo_title_ar = (params?: Record<string, unknown>) =>
  formatMsg("editorial_seo_title_ar", params);
export const editorial_seo_desc_en = (params?: Record<string, unknown>) =>
  formatMsg("editorial_seo_desc_en", params);
export const editorial_seo_desc_ar = (params?: Record<string, unknown>) =>
  formatMsg("editorial_seo_desc_ar", params);
export const editorial_outline_empty = (params?: Record<string, unknown>) =>
  formatMsg("editorial_outline_empty", params);
export const editorial_revisions_empty = (params?: Record<string, unknown>) =>
  formatMsg("editorial_revisions_empty", params);
export const editorial_status_draft = (params?: Record<string, unknown>) =>
  formatMsg("editorial_status_draft", params);
export const editorial_status_review = (params?: Record<string, unknown>) =>
  formatMsg("editorial_status_review", params);
export const editorial_status_published = (params?: Record<string, unknown>) =>
  formatMsg("editorial_status_published", params);
export const editorial_status_archived = (params?: Record<string, unknown>) =>
  formatMsg("editorial_status_archived", params);
export const editorial_type_article = (params?: Record<string, unknown>) =>
  formatMsg("editorial_type_article", params);
export const editorial_type_announcement = (params?: Record<string, unknown>) =>
  formatMsg("editorial_type_announcement", params);
export const editorial_type_research = (params?: Record<string, unknown>) =>
  formatMsg("editorial_type_research", params);
export const editorial_type_engineering = (params?: Record<string, unknown>) =>
  formatMsg("editorial_type_engineering", params);
export const editorial_type_event = (params?: Record<string, unknown>) =>
  formatMsg("editorial_type_event", params);
export const editorial_type_case_study = (params?: Record<string, unknown>) =>
  formatMsg("editorial_type_case_study", params);
export const editorial_words = (params?: Record<string, unknown>) =>
  formatMsg("editorial_words", params);
export const editorial_chars = (params?: Record<string, unknown>) =>
  formatMsg("editorial_chars", params);
export const editorial_min_read = (params?: Record<string, unknown>) =>
  formatMsg("editorial_min_read", params);
export const editorial_unsaved = (params?: Record<string, unknown>) =>
  formatMsg("editorial_unsaved", params);
export const editorial_saved = (params?: Record<string, unknown>) =>
  formatMsg("editorial_saved", params);
export const editorial_err_title = (params?: Record<string, unknown>) =>
  formatMsg("editorial_err_title", params);
export const editorial_err_category = (params?: Record<string, unknown>) =>
  formatMsg("editorial_err_category", params);
export const editorial_err_save = (params?: Record<string, unknown>) =>
  formatMsg("editorial_err_save", params);
export const editorial_err_upload = (params?: Record<string, unknown>) =>
  formatMsg("editorial_err_upload", params);
export const editorial_msg_saved = (params?: Record<string, unknown>) =>
  formatMsg("editorial_msg_saved", params);
export const editorial_msg_created = (params?: Record<string, unknown>) =>
  formatMsg("editorial_msg_created", params);
export const editorial_msg_cover_updated = (params?: Record<string, unknown>) =>
  formatMsg("editorial_msg_cover_updated", params);
export const editorial_msg_image_inserted = (
  params?: Record<string, unknown>,
) => formatMsg("editorial_msg_image_inserted", params);
export const template_category_basic = (params?: Record<string, unknown>) =>
  formatMsg("template_category_basic", params);
export const template_category_data = (params?: Record<string, unknown>) =>
  formatMsg("template_category_data", params);
export const template_category_flow = (params?: Record<string, unknown>) =>
  formatMsg("template_category_flow", params);
export const template_category_layout = (params?: Record<string, unknown>) =>
  formatMsg("template_category_layout", params);
export const template_category_logic = (params?: Record<string, unknown>) =>
  formatMsg("template_category_logic", params);
export const template_category_shapes = (params?: Record<string, unknown>) =>
  formatMsg("template_category_shapes", params);
export const template_certificate_subject_row = (
  params?: Record<string, unknown>,
) => formatMsg("template_certificate_subject_row", params);
export const template_certificate_subject_rows = (
  params?: Record<string, unknown>,
) => formatMsg("template_certificate_subject_rows", params);
export const template_color_colors = (params?: Record<string, unknown>) =>
  formatMsg("template_color_colors", params);
export const template_color_none = (params?: Record<string, unknown>) =>
  formatMsg("template_color_none", params);
export const template_color_opacity = (params?: Record<string, unknown>) =>
  formatMsg("template_color_opacity", params);
export const template_color_picker_open = (params?: Record<string, unknown>) =>
  formatMsg("template_color_picker_open", params);
export const template_color_recent = (params?: Record<string, unknown>) =>
  formatMsg("template_color_recent", params);
export const template_color_select_color = (params?: Record<string, unknown>) =>
  formatMsg("template_color_select_color", params);
export const template_confirm_delete_asset = (
  params?: Record<string, unknown>,
) => formatMsg("template_confirm_delete_asset", params);
export const template_create_hint = (params?: Record<string, unknown>) =>
  formatMsg("template_create_hint", params);
export const template_doc_annual_certificate = (
  params?: Record<string, unknown>,
) => formatMsg("template_doc_annual_certificate", params);
export const template_doc_certificate = (params?: Record<string, unknown>) =>
  formatMsg("template_doc_certificate", params);
export const template_doc_custom = (params?: Record<string, unknown>) =>
  formatMsg("template_doc_custom", params);
export const template_doc_id_card = (params?: Record<string, unknown>) =>
  formatMsg("template_doc_id_card", params);
export const template_doc_receipt = (params?: Record<string, unknown>) =>
  formatMsg("template_doc_receipt", params);
export const template_doc_report = (params?: Record<string, unknown>) =>
  formatMsg("template_doc_report", params);
export const template_doc_seating = (params?: Record<string, unknown>) =>
  formatMsg("template_doc_seating", params);
export const template_doc_term_certificate = (
  params?: Record<string, unknown>,
) => formatMsg("template_doc_term_certificate", params);
export const template_doc_transcript = (params?: Record<string, unknown>) =>
  formatMsg("template_doc_transcript", params);
export const template_download_label = (params?: Record<string, unknown>) =>
  formatMsg("template_download_label", params);
export const template_download_pdf = (params?: Record<string, unknown>) =>
  formatMsg("template_download_pdf", params);
export const template_download_png = (params?: Record<string, unknown>) =>
  formatMsg("template_download_png", params);
export const template_download_svg = (params?: Record<string, unknown>) =>
  formatMsg("template_download_svg", params);
export const template_ds_academic_annual_result = (
  params?: Record<string, unknown>,
) => formatMsg("template_ds_academic_annual_result", params);
export const template_ds_academic_class_results = (
  params?: Record<string, unknown>,
) => formatMsg("template_ds_academic_class_results", params);
export const template_ds_academic_monthly_kashf = (
  params?: Record<string, unknown>,
) => formatMsg("template_ds_academic_monthly_kashf", params);
export const template_ds_academic_term_result = (
  params?: Record<string, unknown>,
) => formatMsg("template_ds_academic_term_result", params);
export const template_ds_academic_transcript = (
  params?: Record<string, unknown>,
) => formatMsg("template_ds_academic_transcript", params);
export const template_ds_exam_control_sheets = (
  params?: Record<string, unknown>,
) => formatMsg("template_ds_exam_control_sheets", params);
export const template_ds_exam_proctors = (params?: Record<string, unknown>) =>
  formatMsg("template_ds_exam_proctors", params);
export const template_ds_exam_seating_plan = (
  params?: Record<string, unknown>,
) => formatMsg("template_ds_exam_seating_plan", params);
export const template_ds_finance_account_statement = (
  params?: Record<string, unknown>,
) => formatMsg("template_ds_finance_account_statement", params);
export const template_ds_finance_accounting_report = (
  params?: Record<string, unknown>,
) => formatMsg("template_ds_finance_accounting_report", params);
export const template_ds_finance_fee_collection = (
  params?: Record<string, unknown>,
) => formatMsg("template_ds_finance_fee_collection", params);
export const template_ds_finance_payment_receipt = (
  params?: Record<string, unknown>,
) => formatMsg("template_ds_finance_payment_receipt", params);
export const template_ds_org_door_signs = (params?: Record<string, unknown>) =>
  formatMsg("template_ds_org_door_signs", params);
export const template_ds_org_id_badges = (params?: Record<string, unknown>) =>
  formatMsg("template_ds_org_id_badges", params);
export const template_element_barcode = (params?: Record<string, unknown>) =>
  formatMsg("template_element_barcode", params);
export const template_element_circle = (params?: Record<string, unknown>) =>
  formatMsg("template_element_circle", params);
export const template_element_divider = (params?: Record<string, unknown>) =>
  formatMsg("template_element_divider", params);
export const template_element_frame = (params?: Record<string, unknown>) =>
  formatMsg("template_element_frame", params);
export const template_element_image = (params?: Record<string, unknown>) =>
  formatMsg("template_element_image", params);
export const template_element_qrcode = (params?: Record<string, unknown>) =>
  formatMsg("template_element_qrcode", params);
export const template_element_rect = (params?: Record<string, unknown>) =>
  formatMsg("template_element_rect", params);
export const template_element_table = (params?: Record<string, unknown>) =>
  formatMsg("template_element_table", params);
export const template_element_text = (params?: Record<string, unknown>) =>
  formatMsg("template_element_text", params);
export const template_export_json = (params?: Record<string, unknown>) =>
  formatMsg("template_export_json", params);
export const template_history_commands = (params?: Record<string, unknown>) =>
  formatMsg("template_history_commands", params);
export const template_history_empty = (params?: Record<string, unknown>) =>
  formatMsg("template_history_empty", params);
export const template_history_initial = (params?: Record<string, unknown>) =>
  formatMsg("template_history_initial", params);
export const template_history_redo = (params?: Record<string, unknown>) =>
  formatMsg("template_history_redo", params);
export const template_history_undo = (params?: Record<string, unknown>) =>
  formatMsg("template_history_undo", params);
export const template_import_failed = (params?: Record<string, unknown>) =>
  formatMsg("template_import_failed", params);
export const template_import_json = (params?: Record<string, unknown>) =>
  formatMsg("template_import_json", params);
export const template_import_success = (params?: Record<string, unknown>) =>
  formatMsg("template_import_success", params);
export const template_inspector_add_column = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_add_column", params);
export const template_inspector_add_dynamic_slot = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_add_dynamic_slot", params);
export const template_inspector_align_items = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_align_items", params);
export const template_inspector_alignment = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_alignment", params);
export const template_inspector_alt_row_background = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_alt_row_background", params);
export const template_inspector_approved_certificate_preset = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_approved_certificate_preset", params);
export const template_inspector_arabic_heading = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_arabic_heading", params);
export const template_inspector_ascending = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_ascending", params);
export const template_inspector_automatic = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_automatic", params);
export const template_inspector_automatic_columns = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_automatic_columns", params);
export const template_inspector_average = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_average", params);
export const template_inspector_background = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_background", params);
export const template_inspector_background_color = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_background_color", params);
export const template_inspector_beginning = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_beginning", params);
export const template_inspector_bold = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_bold", params);
export const template_inspector_border_color = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_border_color", params);
export const template_inspector_border_width = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_border_width", params);
export const template_inspector_border_width_label = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_border_width_label", params);
export const template_inspector_center = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_center", params);
export const template_inspector_code_data = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_code_data", params);
export const template_inspector_code_text_size = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_code_text_size", params);
export const template_inspector_color = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_color", params);
export const template_inspector_column_count = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_column_count", params);
export const template_inspector_column_display = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_column_display", params);
export const template_inspector_column_format = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_column_format", params);
export const template_inspector_column_gap = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_column_gap", params);
export const template_inspector_columns = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_columns", params);
export const template_inspector_columns_example = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_columns_example", params);
export const template_inspector_component_id = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_component_id", params);
export const template_inspector_content = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_content", params);
export const template_inspector_content_font_size = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_content_font_size", params);
export const template_inspector_content_font_weight = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_content_font_weight", params);
export const template_inspector_content_overflow = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_content_overflow", params);
export const template_inspector_content_text_color = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_content_text_color", params);
export const template_inspector_corner_radius = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_corner_radius", params);
export const template_inspector_corner_radius_label = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_corner_radius_label", params);
export const template_inspector_count = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_count", params);
export const template_inspector_custom_image = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_custom_image", params);
export const template_inspector_dashed = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_dashed", params);
export const template_inspector_data_display = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_data_display", params);
export const template_inspector_data_or_link = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_data_or_link", params);
export const template_inspector_data_source = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_data_source", params);
export const template_inspector_default_value = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_default_value", params);
export const template_inspector_delete_element = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_delete_element", params);
export const template_inspector_descending = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_descending", params);
export const template_inspector_direction = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_direction", params);
export const template_inspector_display_condition = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_display_condition", params);
export const template_inspector_distribute = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_distribute", params);
export const template_inspector_distribute_column_widths_equally = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_distribute_column_widths_equally", params);
export const template_inspector_distribute_equally = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_distribute_equally", params);
export const template_inspector_dotted = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_dotted", params);
export const template_inspector_duplicate_element = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_duplicate_element", params);
export const template_inspector_dynamic_columns = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_dynamic_columns", params);
export const template_inspector_dynamic_columns_desc = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_dynamic_columns_desc", params);
export const template_inspector_dynamic_columns_region_count = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_dynamic_columns_region_count", params);
export const template_inspector_dynamic_slot_add_help = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_dynamic_slot_add_help", params);
export const template_inspector_dynamic_slot_move_help = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_dynamic_slot_move_help", params);
export const template_inspector_editor_properties = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_editor_properties", params);
export const template_inspector_element_details = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_element_details", params);
export const template_inspector_element_properties = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_element_properties", params);
export const template_inspector_ellipsis = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_ellipsis", params);
export const template_inspector_empty_list_message = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_empty_list_message", params);
export const template_inspector_empty_table_placeholder = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_empty_table_placeholder", params);
export const template_inspector_end = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_end", params);
export const template_inspector_english_heading = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_english_heading", params);
export const template_inspector_equal_spacing = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_equal_spacing", params);
export const template_inspector_error_correction = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_error_correction", params);
export const template_inspector_field = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_field", params);
export const template_inspector_fill_and_border = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_fill_and_border", params);
export const template_inspector_fill_color = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_fill_color", params);
export const template_inspector_filter_condition = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_filter_condition", params);
export const template_inspector_fit_contain = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_fit_contain", params);
export const template_inspector_fit_cover = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_fit_cover", params);
export const template_inspector_fit_fill = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_fit_fill", params);
export const template_inspector_fit_original = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_fit_original", params);
export const template_inspector_fit_to_bounds = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_fit_to_bounds", params);
export const template_inspector_fit_to_bounds_desc = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_fit_to_bounds_desc", params);
export const template_inspector_font_family_label = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_font_family_label", params);
export const template_inspector_font_size = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_font_size", params);
export const template_inspector_font_size_label = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_font_size_label", params);
export const template_inspector_font_style = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_font_style", params);
export const template_inspector_font_weight = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_font_weight", params);
export const template_inspector_foreground = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_foreground", params);
export const template_inspector_format = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_format", params);
export const template_inspector_formatting = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_formatting", params);
export const template_inspector_general = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_general", params);
export const template_inspector_good = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_good", params);
export const template_inspector_grand_total_row = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_grand_total_row", params);
export const template_inspector_grid = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_grid", params);
export const template_inspector_grid_lines = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_grid_lines", params);
export const template_inspector_header_alignment = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_header_alignment", params);
export const template_inspector_header_background = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_header_background", params);
export const template_inspector_header_height = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_header_height", params);
export const template_inspector_heading_font_size = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_heading_font_size", params);
export const template_inspector_heading_font_weight = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_heading_font_weight", params);
export const template_inspector_height = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_height", params);
export const template_inspector_hide = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_hide", params);
export const template_inspector_hide_properties = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_hide_properties", params);
export const template_inspector_high = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_high", params);
export const template_inspector_image = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_image", params);
export const template_inspector_image_fit = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_image_fit", params);
export const template_inspector_image_id = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_image_id", params);
export const template_inspector_image_layer = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_image_layer", params);
export const template_inspector_image_media_library = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_image_media_library", params);
export const template_inspector_image_source_expression = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_image_source_expression", params);
export const template_inspector_image_upload_failed = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_image_upload_failed", params);
export const template_inspector_index_name = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_index_name", params);
export const template_inspector_inherit = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_inherit", params);
export const template_inspector_inner_padding = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_inner_padding", params);
export const template_inspector_italic = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_italic", params);
export const template_inspector_item_name = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_item_name", params);
export const template_inspector_item_spacing = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_item_spacing", params);
export const template_inspector_justify = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_justify", params);
export const template_inspector_label = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_label", params);
export const template_inspector_layer_name = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_layer_name", params);
export const template_inspector_layout_direction = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_layout_direction", params);
export const template_inspector_left = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_left", params);
export const template_inspector_left_to_right = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_left_to_right", params);
export const template_inspector_length = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_length", params);
export const template_inspector_letter_case = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_letter_case", params);
export const template_inspector_letter_spacing = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_letter_spacing", params);
export const template_inspector_light = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_light", params);
export const template_inspector_line_height = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_line_height", params);
export const template_inspector_line_through = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_line_through", params);
export const template_inspector_lock_element = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_lock_element", params);
export const template_inspector_logo_reference = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_logo_reference", params);
export const template_inspector_logo_size_percent = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_logo_size_percent", params);
export const template_inspector_low = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_low", params);
export const template_inspector_lowercase = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_lowercase", params);
export const template_inspector_ltr = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_ltr", params);
export const template_inspector_max = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_max", params);
export const template_inspector_max_lines = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_max_lines", params);
export const template_inspector_maximum_limit = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_maximum_limit", params);
export const template_inspector_media_file_id_placeholder = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_media_file_id_placeholder", params);
export const template_inspector_medium = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_medium", params);
export const template_inspector_min = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_min", params);
export const template_inspector_module_width = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_module_width", params);
export const template_inspector_move_down = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_move_down", params);
export const template_inspector_move_up = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_move_up", params);
export const template_inspector_none = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_none", params);
export const template_inspector_normal = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_normal", params);
export const template_inspector_opacity = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_opacity", params);
export const template_inspector_optional_rows = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_optional_rows", params);
export const template_inspector_outer_border = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_outer_border", params);
export const template_inspector_page_break_print_hint = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_page_break_print_hint", params);
export const template_inspector_page_number_format = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_page_number_format", params);
export const template_inspector_page_properties = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_page_properties", params);
export const template_inspector_page_setup = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_page_setup", params);
export const template_inspector_position_size = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_position_size", params);
export const template_inspector_preset_minimal = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_preset_minimal", params);
export const template_inspector_preset_modern = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_preset_modern", params);
export const template_inspector_preset_official = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_preset_official", params);
export const template_inspector_preset_striped = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_preset_striped", params);
export const template_inspector_preview_columns = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_preview_columns", params);
export const template_inspector_quiet_zone = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_quiet_zone", params);
export const template_inspector_repeat_direction = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_repeat_direction", params);
export const template_inspector_repeat_source = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_repeat_source", params);
export const template_inspector_replace_image = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_replace_image", params);
export const template_inspector_replace_missing_id = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_replace_missing_id", params);
export const template_inspector_replace_success = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_replace_success", params);
export const template_inspector_replacing_image = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_replacing_image", params);
export const template_inspector_resize_panel = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_resize_panel", params);
export const template_inspector_right = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_right", params);
export const template_inspector_right_to_left = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_right_to_left", params);
export const template_inspector_rotation = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_rotation", params);
export const template_inspector_row_background = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_row_background", params);
export const template_inspector_row_gap = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_row_gap", params);
export const template_inspector_row_height = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_row_height", params);
export const template_inspector_rtl = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_rtl", params);
export const template_inspector_select_element_hint = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_select_element_hint", params);
export const template_inspector_selected_width = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_selected_width", params);
export const template_inspector_shape_circle = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_shape_circle", params);
export const template_inspector_shape_ellipse = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_shape_ellipse", params);
export const template_inspector_shape_line = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_shape_line", params);
export const template_inspector_shape_properties = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_shape_properties", params);
export const template_inspector_shape_rectangle = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_shape_rectangle", params);
export const template_inspector_shape_rounded_rectangle = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_shape_rounded_rectangle", params);
export const template_inspector_shape_type = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_shape_type", params);
export const template_inspector_show_data_below_symbol = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_show_data_below_symbol", params);
export const template_inspector_show_element = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_show_element", params);
export const template_inspector_show_header = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_show_header", params);
export const template_inspector_show_page_number = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_show_page_number", params);
export const template_inspector_show_properties = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_show_properties", params);
export const template_inspector_size = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_size", params);
export const template_inspector_solid = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_solid", params);
export const template_inspector_sort_by = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_sort_by", params);
export const template_inspector_sort_direction = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_sort_direction", params);
export const template_inspector_spacing = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_spacing", params);
export const template_inspector_start = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_start", params);
export const template_inspector_stretch = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_stretch", params);
export const template_inspector_stroke_color = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_stroke_color", params);
export const template_inspector_style = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_style", params);
export const template_inspector_subject = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_subject", params);
export const template_inspector_sum = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_sum", params);
export const template_inspector_symbol_color = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_symbol_color", params);
export const template_inspector_symbol_height = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_symbol_height", params);
export const template_inspector_table = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_table", params);
export const template_inspector_table_direction = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_table_direction", params);
export const template_inspector_table_presets = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_table_presets", params);
export const template_inspector_table_settings = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_table_settings", params);
export const template_inspector_text_alignment = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_text_alignment", params);
export const template_inspector_text_color = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_text_color", params);
export const template_inspector_text_color_label = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_text_color_label", params);
export const template_inspector_text_decoration = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_text_decoration", params);
export const template_inspector_text_direction = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_text_direction", params);
export const template_inspector_text_expression_placeholder = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_text_expression_placeholder", params);
export const template_inspector_text_properties = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_text_properties", params);
export const template_inspector_thickness = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_thickness", params);
export const template_inspector_total = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_total", params);
export const template_inspector_total_label = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_total_label", params);
export const template_inspector_unchanged_case = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_unchanged_case", params);
export const template_inspector_underline = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_underline", params);
export const template_inspector_unit_mm = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_unit_mm", params);
export const template_inspector_update_failed = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_update_failed", params);
export const template_inspector_uppercase = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_uppercase", params);
export const template_inspector_visible = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_visible", params);
export const template_inspector_watermark_text = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_watermark_text", params);
export const template_inspector_watermark_type = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_watermark_type", params);
export const template_inspector_width = (params?: Record<string, unknown>) =>
  formatMsg("template_inspector_width", params);
export const template_inspector_width_budget = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_width_budget", params);
export const template_inspector_wrap_items = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_wrap_items", params);
export const template_inspector_yemeni_certificate_preset_title = (
  params?: Record<string, unknown>,
) => formatMsg("template_inspector_yemeni_certificate_preset_title", params);
export const template_label_doc_type = (params?: Record<string, unknown>) =>
  formatMsg("template_label_doc_type", params);
export const template_label_entity = (params?: Record<string, unknown>) =>
  formatMsg("template_label_entity", params);
export const template_label_name_ar = (params?: Record<string, unknown>) =>
  formatMsg("template_label_name_ar", params);
export const template_label_name_en = (params?: Record<string, unknown>) =>
  formatMsg("template_label_name_en", params);
export const template_load_more = (params?: Record<string, unknown>) =>
  formatMsg("template_load_more", params);
export const template_loading = (params?: Record<string, unknown>) =>
  formatMsg("template_loading", params);
export const template_margin_bottom = (params?: Record<string, unknown>) =>
  formatMsg("template_margin_bottom", params);
export const template_margin_left = (params?: Record<string, unknown>) =>
  formatMsg("template_margin_left", params);
export const template_margin_right = (params?: Record<string, unknown>) =>
  formatMsg("template_margin_right", params);
export const template_margin_top = (params?: Record<string, unknown>) =>
  formatMsg("template_margin_top", params);
export const template_msg_drag_asset = (params?: Record<string, unknown>) =>
  formatMsg("template_msg_drag_asset", params);
export const template_msg_drag_element = (params?: Record<string, unknown>) =>
  formatMsg("template_msg_drag_element", params);
export const template_msg_drag_text = (params?: Record<string, unknown>) =>
  formatMsg("template_msg_drag_text", params);
export const template_msg_empty_page = (params?: Record<string, unknown>) =>
  formatMsg("template_msg_empty_page", params);
export const template_msg_no_assets = (params?: Record<string, unknown>) =>
  formatMsg("template_msg_no_assets", params);
export const template_msg_no_results = (params?: Record<string, unknown>) =>
  formatMsg("template_msg_no_results", params);
export const template_msg_no_vars = (params?: Record<string, unknown>) =>
  formatMsg("template_msg_no_vars", params);
export const template_msg_var_drag = (params?: Record<string, unknown>) =>
  formatMsg("template_msg_var_drag", params);
export const template_orientation_horz = (params?: Record<string, unknown>) =>
  formatMsg("template_orientation_horz", params);
export const template_orientation_vert = (params?: Record<string, unknown>) =>
  formatMsg("template_orientation_vert", params);
export const template_page_add = (params?: Record<string, unknown>) =>
  formatMsg("template_page_add", params);
export const template_page_add_tooltip = (params?: Record<string, unknown>) =>
  formatMsg("template_page_add_tooltip", params);
export const template_page_delete = (params?: Record<string, unknown>) =>
  formatMsg("template_page_delete", params);
export const template_page_duplicate = (params?: Record<string, unknown>) =>
  formatMsg("template_page_duplicate", params);
export const template_page_move_next = (params?: Record<string, unknown>) =>
  formatMsg("template_page_move_next", params);
export const template_page_move_prev = (params?: Record<string, unknown>) =>
  formatMsg("template_page_move_prev", params);
export const template_page_number = (params?: Record<string, unknown>) =>
  formatMsg("template_page_number", params);
export const template_page_reorder = (params?: Record<string, unknown>) =>
  formatMsg("template_page_reorder", params);
export const template_pages_count = (params?: Record<string, unknown>) =>
  formatMsg("template_pages_count", params);
export const template_panel_history = (params?: Record<string, unknown>) =>
  formatMsg("template_panel_history", params);
export const template_panel_layers = (params?: Record<string, unknown>) =>
  formatMsg("template_panel_layers", params);
export const template_panel_variables = (params?: Record<string, unknown>) =>
  formatMsg("template_panel_variables", params);
export const template_placeholder_name_ar = (
  params?: Record<string, unknown>,
) => formatMsg("template_placeholder_name_ar", params);
export const template_placeholder_name_en = (
  params?: Record<string, unknown>,
) => formatMsg("template_placeholder_name_en", params);
export const template_preview_sample_data = (
  params?: Record<string, unknown>,
) => formatMsg("template_preview_sample_data", params);
export const template_prop_border = (params?: Record<string, unknown>) =>
  formatMsg("template_prop_border", params);
export const template_prop_corners = (params?: Record<string, unknown>) =>
  formatMsg("template_prop_corners", params);
export const template_prop_custom_dims = (params?: Record<string, unknown>) =>
  formatMsg("template_prop_custom_dims", params);
export const template_prop_data = (params?: Record<string, unknown>) =>
  formatMsg("template_prop_data", params);
export const template_prop_fill = (params?: Record<string, unknown>) =>
  formatMsg("template_prop_fill", params);
export const template_prop_fit = (params?: Record<string, unknown>) =>
  formatMsg("template_prop_fit", params);
export const template_prop_format = (params?: Record<string, unknown>) =>
  formatMsg("template_prop_format", params);
export const template_prop_height = (params?: Record<string, unknown>) =>
  formatMsg("template_prop_height", params);
export const template_prop_margins = (params?: Record<string, unknown>) =>
  formatMsg("template_prop_margins", params);
export const template_prop_page_orientation = (
  params?: Record<string, unknown>,
) => formatMsg("template_prop_page_orientation", params);
export const template_prop_page_size = (params?: Record<string, unknown>) =>
  formatMsg("template_prop_page_size", params);
export const template_prop_width = (params?: Record<string, unknown>) =>
  formatMsg("template_prop_width", params);
export const template_remove_background = (params?: Record<string, unknown>) =>
  formatMsg("template_remove_background", params);
export const template_schema_academic_group = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_academic_group", params);
export const template_schema_academic_rank = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_academic_rank", params);
export const template_schema_academic_status_decision = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_academic_status_decision", params);
export const template_schema_academic_year = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_academic_year", params);
export const template_schema_amount_numeric = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_amount_numeric", params);
export const template_schema_amount_words = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_amount_words", params);
export const template_schema_annual_total = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_annual_total", params);
export const template_schema_birth_date = (params?: Record<string, unknown>) =>
  formatMsg("template_schema_birth_date", params);
export const template_schema_birth_place = (params?: Record<string, unknown>) =>
  formatMsg("template_schema_birth_place", params);
export const template_schema_cashier_name = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_cashier_name", params);
export const template_schema_checkout_url = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_checkout_url", params);
export const template_schema_class_rank = (params?: Record<string, unknown>) =>
  formatMsg("template_schema_class_rank", params);
export const template_schema_class_teacher = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_class_teacher", params);
export const template_schema_committee_student_count = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_committee_student_count", params);
export const template_schema_country_name = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_country_name", params);
export const template_schema_cumulative_grade = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_cumulative_grade", params);
export const template_schema_cumulative_percentage = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_cumulative_percentage", params);
export const template_schema_currency = (params?: Record<string, unknown>) =>
  formatMsg("template_schema_currency", params);
export const template_schema_current_time = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_current_time", params);
export const template_schema_current_year = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_current_year", params);
export const template_schema_department = (params?: Record<string, unknown>) =>
  formatMsg("template_schema_department", params);
export const template_schema_description = (params?: Record<string, unknown>) =>
  formatMsg("template_schema_description", params);
export const template_schema_desk_number = (params?: Record<string, unknown>) =>
  formatMsg("template_schema_desk_number", params);
export const template_schema_employee_group = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_employee_group", params);
export const template_schema_employee_name = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_employee_name", params);
export const template_schema_employee_number = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_employee_number", params);
export const template_schema_exam_date_time = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_exam_date_time", params);
export const template_schema_exam_group = (params?: Record<string, unknown>) =>
  formatMsg("template_schema_exam_group", params);
export const template_schema_exam_hall = (params?: Record<string, unknown>) =>
  formatMsg("template_schema_exam_hall", params);
export const template_schema_exam_session_name = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_exam_session_name", params);
export const template_schema_final_result = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_final_result", params);
export const template_schema_grace_marks = (params?: Record<string, unknown>) =>
  formatMsg("template_schema_grace_marks", params);
export const template_schema_guardian_name = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_guardian_name", params);
export const template_schema_issued_date = (params?: Record<string, unknown>) =>
  formatMsg("template_schema_issued_date", params);
export const template_schema_job_title = (params?: Record<string, unknown>) =>
  formatMsg("template_schema_job_title", params);
export const template_schema_maximum_score = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_maximum_score", params);
export const template_schema_minimum_score = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_minimum_score", params);
export const template_schema_ministry_emblem = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_ministry_emblem", params);
export const template_schema_ministry_name = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_ministry_name", params);
export const template_schema_nationality = (params?: Record<string, unknown>) =>
  formatMsg("template_schema_nationality", params);
export const template_schema_official_seat_number = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_official_seat_number", params);
export const template_schema_org_address = (params?: Record<string, unknown>) =>
  formatMsg("template_schema_org_address", params);
export const template_schema_org_email = (params?: Record<string, unknown>) =>
  formatMsg("template_schema_org_email", params);
export const template_schema_org_primary_color = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_org_primary_color", params);
export const template_schema_org_tax_id = (params?: Record<string, unknown>) =>
  formatMsg("template_schema_org_tax_id", params);
export const template_schema_organization_group = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_organization_group", params);
export const template_schema_organization_logo = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_organization_logo", params);
export const template_schema_organization_name_ar = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_organization_name_ar", params);
export const template_schema_organization_name_en = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_organization_name_en", params);
export const template_schema_original_score = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_original_score", params);
export const template_schema_overall_grade = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_overall_grade", params);
export const template_schema_overall_percentage = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_overall_percentage", params);
export const template_schema_payer_phone = (params?: Record<string, unknown>) =>
  formatMsg("template_schema_payer_phone", params);
export const template_schema_payer_recipient = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_payer_recipient", params);
export const template_schema_payment_method = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_payment_method", params);
export const template_schema_principal_name = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_principal_name", params);
export const template_schema_receipt_date = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_receipt_date", params);
export const template_schema_receipt_group = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_receipt_group", params);
export const template_schema_receipt_number = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_receipt_number", params);
export const template_schema_reference_number = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_reference_number", params);
export const template_schema_region_name = (params?: Record<string, unknown>) =>
  formatMsg("template_schema_region_name", params);
export const template_schema_report_group = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_report_group", params);
export const template_schema_report_period = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_report_period", params);
export const template_schema_resit_round = (params?: Record<string, unknown>) =>
  formatMsg("template_schema_resit_round", params);
export const template_schema_student_class_section = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_student_class_section", params);
export const template_schema_student_full_name = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_student_full_name", params);
export const template_schema_student_grade_level = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_student_grade_level", params);
export const template_schema_student_group = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_student_group", params);
export const template_schema_student_name = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_student_name", params);
export const template_schema_student_national_id = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_student_national_id", params);
export const template_schema_student_number = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_student_number", params);
export const template_schema_student_seat_number = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_student_seat_number", params);
export const template_schema_subject_name = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_subject_name", params);
export const template_schema_subjects_grades_table = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_subjects_grades_table", params);
export const template_schema_summary_group = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_summary_group", params);
export const template_schema_system_group = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_system_group", params);
export const template_schema_total_score = (params?: Record<string, unknown>) =>
  formatMsg("template_schema_total_score", params);
export const template_schema_treasury_account = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_treasury_account", params);
export const template_schema_verification_qr = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_verification_qr", params);
export const template_schema_voucher_beneficiary = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_voucher_beneficiary", params);
export const template_schema_voucher_group = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_voucher_group", params);
export const template_schema_voucher_source = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_voucher_source", params);
export const template_schema_voucher_status = (
  params?: Record<string, unknown>,
) => formatMsg("template_schema_voucher_status", params);
export const template_schema_zatca_qr = (params?: Record<string, unknown>) =>
  formatMsg("template_schema_zatca_qr", params);
export const template_search_elements = (params?: Record<string, unknown>) =>
  formatMsg("template_search_elements", params);
export const template_search_placeholder = (params?: Record<string, unknown>) =>
  formatMsg("template_search_placeholder", params);
export const template_set_as_background = (params?: Record<string, unknown>) =>
  formatMsg("template_set_as_background", params);
export const template_share_copy_link = (params?: Record<string, unknown>) =>
  formatMsg("template_share_copy_link", params);
export const template_share_link_copied = (params?: Record<string, unknown>) =>
  formatMsg("template_share_link_copied", params);
export const template_table_col1 = (params?: Record<string, unknown>) =>
  formatMsg("template_table_col1", params);
export const template_table_col2 = (params?: Record<string, unknown>) =>
  formatMsg("template_table_col2", params);
export const template_table_filter = (params?: Record<string, unknown>) =>
  formatMsg("template_table_filter", params);
export const template_table_group_by = (params?: Record<string, unknown>) =>
  formatMsg("template_table_group_by", params);
export const template_table_repeat_header = (
  params?: Record<string, unknown>,
) => formatMsg("template_table_repeat_header", params);
export const template_table_sort_asc = (params?: Record<string, unknown>) =>
  formatMsg("template_table_sort_asc", params);
export const template_table_sort_by = (params?: Record<string, unknown>) =>
  formatMsg("template_table_sort_by", params);
export const template_table_sort_desc = (params?: Record<string, unknown>) =>
  formatMsg("template_table_sort_desc", params);
export const template_table_sort_dir = (params?: Record<string, unknown>) =>
  formatMsg("template_table_sort_dir", params);
export const template_table_subtotals = (params?: Record<string, unknown>) =>
  formatMsg("template_table_subtotals", params);
export const template_text_new = (params?: Record<string, unknown>) =>
  formatMsg("template_text_new", params);
export const template_title_assets = (params?: Record<string, unknown>) =>
  formatMsg("template_title_assets", params);
export const template_tooltip_back = (params?: Record<string, unknown>) =>
  formatMsg("template_tooltip_back", params);
export const template_tooltip_bring_forward = (
  params?: Record<string, unknown>,
) => formatMsg("template_tooltip_bring_forward", params);
export const template_tooltip_copy_tag = (params?: Record<string, unknown>) =>
  formatMsg("template_tooltip_copy_tag", params);
export const template_tooltip_delete = (params?: Record<string, unknown>) =>
  formatMsg("template_tooltip_delete", params);
export const template_tooltip_disable_snap = (
  params?: Record<string, unknown>,
) => formatMsg("template_tooltip_disable_snap", params);
export const template_tooltip_duplicate = (params?: Record<string, unknown>) =>
  formatMsg("template_tooltip_duplicate", params);
export const template_tooltip_enable_snap = (
  params?: Record<string, unknown>,
) => formatMsg("template_tooltip_enable_snap", params);
export const template_tooltip_grid = (params?: Record<string, unknown>) =>
  formatMsg("template_tooltip_grid", params);
export const template_tooltip_insert_var = (params?: Record<string, unknown>) =>
  formatMsg("template_tooltip_insert_var", params);
export const template_tooltip_lock = (params?: Record<string, unknown>) =>
  formatMsg("template_tooltip_lock", params);
export const template_tooltip_redo = (params?: Record<string, unknown>) =>
  formatMsg("template_tooltip_redo", params);
export const template_tooltip_rulers = (params?: Record<string, unknown>) =>
  formatMsg("template_tooltip_rulers", params);
export const template_tooltip_send_backward = (
  params?: Record<string, unknown>,
) => formatMsg("template_tooltip_send_backward", params);
export const template_tooltip_snap = (params?: Record<string, unknown>) =>
  formatMsg("template_tooltip_snap", params);
export const template_tooltip_undo = (params?: Record<string, unknown>) =>
  formatMsg("template_tooltip_undo", params);
export const template_tooltip_unlock = (params?: Record<string, unknown>) =>
  formatMsg("template_tooltip_unlock", params);
export const template_tooltip_zoom_in = (params?: Record<string, unknown>) =>
  formatMsg("template_tooltip_zoom_in", params);
export const template_tooltip_zoom_out = (params?: Record<string, unknown>) =>
  formatMsg("template_tooltip_zoom_out", params);
export const template_var_name = (params?: Record<string, unknown>) =>
  formatMsg("template_var_name", params);
export const template_var_source = (params?: Record<string, unknown>) =>
  formatMsg("template_var_source", params);
export const template_vars_cat_academic = (params?: Record<string, unknown>) =>
  formatMsg("template_vars_cat_academic", params);
export const template_vars_cat_all = (params?: Record<string, unknown>) =>
  formatMsg("template_vars_cat_all", params);
export const template_vars_cat_finance = (params?: Record<string, unknown>) =>
  formatMsg("template_vars_cat_finance", params);
export const template_vars_cat_org = (params?: Record<string, unknown>) =>
  formatMsg("template_vars_cat_org", params);
export const template_vars_cat_report = (params?: Record<string, unknown>) =>
  formatMsg("template_vars_cat_report", params);
export const template_vars_cat_template = (params?: Record<string, unknown>) =>
  formatMsg("template_vars_cat_template", params);
export const template_versions_current = (params?: Record<string, unknown>) =>
  formatMsg("template_versions_current", params);
export const template_versions_empty = (params?: Record<string, unknown>) =>
  formatMsg("template_versions_empty", params);
export const template_versions_publish_new = (
  params?: Record<string, unknown>,
) => formatMsg("template_versions_publish_new", params);
export const template_versions_published = (params?: Record<string, unknown>) =>
  formatMsg("template_versions_published", params);
export const template_versions_published_badge = (
  params?: Record<string, unknown>,
) => formatMsg("template_versions_published_badge", params);
export const template_versions_restore = (params?: Record<string, unknown>) =>
  formatMsg("template_versions_restore", params);
export const template_versions_restored = (params?: Record<string, unknown>) =>
  formatMsg("template_versions_restored", params);
export const template_versions_title = (params?: Record<string, unknown>) =>
  formatMsg("template_versions_title", params);
export const template_zoom_fit = (params?: Record<string, unknown>) =>
  formatMsg("template_zoom_fit", params);
export const template_zoom_level = (params?: Record<string, unknown>) =>
  formatMsg("template_zoom_level", params);
export const templates_selected_items = (params?: Record<string, unknown>) =>
  formatMsg("templates_selected_items", params);
export const ui_copy_student_profile_photo_de522661 = (
  params?: Record<string, unknown>,
) => formatMsg("ui_copy_student_profile_photo_de522661", params);
export const ui_copy_template_saved_successfully_299be978 = (
  params?: Record<string, unknown>,
) => formatMsg("ui_copy_template_saved_successfully_299be978", params);
