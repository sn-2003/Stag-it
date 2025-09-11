// Replace 'G-XXXXXXXXXX' with your actual Google Analytics 4 Measurement ID
export const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || 'G-XXXXXXXXXX';

// Log page views
export const pageview = (url: string) => {
  if (typeof window === 'undefined') return;
  if (!(window as any).gtag) {
    console.warn('Google Analytics has not been initialized');
    return;
  }
  
  try {
    (window as any).gtag('config', GA_MEASUREMENT_ID, {
      page_path: url,
    });
  } catch (error) {
    console.error('Error tracking pageview:', error);
  }
};

// Log specific events
type EventParams = {
  action: string;
  category: string;
  label?: string;
  value?: number;
};

export const event = ({ action, category, label, value }: EventParams) => {
  if (typeof window === 'undefined') return;
  if (!(window as any).gtag) {
    console.warn('Google Analytics has not been initialized');
    return;
  }

  try {
    (window as any).gtag('event', action, {
      event_category: category,
      event_label: label,
      value: value,
    });
  } catch (error) {
    console.error('Error tracking event:', error);
  }
};
