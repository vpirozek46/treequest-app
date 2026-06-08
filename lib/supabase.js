import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://iwxhravqvrkueysnlsdc.supabase.co';
const supabaseAnonKey = 'sem_vloz_svuj_publishable_key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);