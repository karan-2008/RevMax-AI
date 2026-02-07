
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ukgmtwymokjndxkmzzgd.supabase.co';
const supabaseKey = 'sb_publishable_shA3AQVn8Uh1nPe8A3H-Hg_9zNVPCUS';

export const supabase = createClient(supabaseUrl, supabaseKey);
