export type Event = {
  id: string;
  title: string;
  description: string | null;
  start_date: string;
  end_date: string;
  is_all_day: boolean;
  venue: string | null;
  category: string | null;
  source_url: string;
  source_site: string;
  scraped_at: string;
  updated_at: string;
};
