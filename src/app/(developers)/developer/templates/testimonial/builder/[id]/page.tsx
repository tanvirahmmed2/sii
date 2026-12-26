'use client';
import React from 'react';
import DeveloperTemplateBuilder from 'src/component/developer/templates/DeveloperTemplateBuilder';
import useTranslation from 'next-translate/useTranslation';

export default function StudentTestimonialBuilderPage() {
  const { t } = useTranslation('common');
    return <DeveloperTemplateBuilder taskKey="student_testimonial" exitUrl="/developer/templates/testimonial" title={t("Testimonial Studio")} />;
}
