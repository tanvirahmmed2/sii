'use client';
import React from 'react';
import DeveloperTemplateBuilder from 'src/component/developer/templates/DeveloperTemplateBuilder';
import useTranslation from 'next-translate/useTranslation';

export default function PaymentReceiptBuilderPage() {
  const { t } = useTranslation('common');
    return <DeveloperTemplateBuilder taskKey="payment_receipt" exitUrl="/developer/templates/payment-receipt" title={t("Payment Receipt Studio")} />;
}
