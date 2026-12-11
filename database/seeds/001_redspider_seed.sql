
-- =========================================
-- REDSPIDER INITIAL DATABASE SEED
-- =========================================

-- 1. BUSINESS
INSERT INTO businesses (name, business_code, status)
SELECT 'RedSpider Web & Art Design', 'redspider', 'active'
WHERE NOT EXISTS (
    SELECT 1
    FROM businesses
    WHERE business_code = 'redspider'
);

-- 2. SERVICES
INSERT INTO services (business_id, service_name, description)
SELECT b.id, s.service_name, s.description
FROM businesses b
CROSS JOIN (
    SELECT 'Web Design & Development' AS service_name,
           'Website design and development services.' AS description
    UNION ALL SELECT 'Ecommerce Website Development',
           'Online store development services.'
    UNION ALL SELECT 'Real Estate Website Development',
           'Website solutions for real estate businesses.'
    UNION ALL SELECT 'Mobile App Development',
           'Mobile application development services.'
    UNION ALL SELECT 'Branding & Logo Design',
           'Brand identity and logo design services.'
    UNION ALL SELECT 'Graphic Design',
           'Creative graphic design services.'
    UNION ALL SELECT 'Brochure & Company Profile Design',
           'Business brochure and company profile design.'
    UNION ALL SELECT 'Email Marketing',
           'Email marketing services.'
    UNION ALL SELECT 'SMS Marketing',
           'SMS marketing services.'
    UNION ALL SELECT 'Web Hosting & Server Solutions',
           'Web hosting and server solutions.'
    UNION ALL SELECT 'WhatsApp Business API Integration',
           'WhatsApp Business API integration services.'
    UNION ALL SELECT 'SEO',
           'Search engine optimization services.'
    UNION ALL SELECT 'Social Media Agency',
           'Social media management and marketing services.'
) s
WHERE b.business_code = 'redspider'
AND NOT EXISTS (
    SELECT 1
    FROM services existing
    WHERE existing.business_id = b.id
      AND existing.service_name = s.service_name
);

-- 3. INITIAL COMPANY KNOWLEDGE
INSERT INTO knowledge_documents
(business_id, title, content, source)
SELECT b.id, k.title, k.content, 'initial_seed'
FROM businesses b
CROSS JOIN (
    SELECT
        'Company Introduction' AS title,
        'RedSpider Web & Art Design provides digital services including web development, design, marketing, hosting and business integrations. The AI receptionist should use only approved company information when answering callers.' AS content

    UNION ALL

    SELECT
        'Pricing Policy',
        'Do not invent or promise prices, discounts, quotations or packages. If a caller asks about pricing, explain that the team will need to review their requirements.'

    UNION ALL

    SELECT
        'Timeline Policy',
        'Do not promise project delivery dates or completion timelines. Explain that timelines depend on the project requirements and need confirmation from the team.'

    UNION ALL

    SELECT
        'Existing Project Enquiries',
        'If a caller asks about an existing project, explain politely that the team needs to assist with project-specific updates. Do not pretend to access project records or transfer the call.'

    UNION ALL

    SELECT
        'Unknown Questions',
        'If information is not available in the approved company knowledge, be honest. Do not guess or invent an answer. Offer to record the enquiry for the team.'
) k
WHERE b.business_code = 'redspider'
AND NOT EXISTS (
    SELECT 1
    FROM knowledge_documents existing
    WHERE existing.business_id = b.id
      AND existing.title = k.title
);
