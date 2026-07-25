import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import "react-native-url-polyfill/auto";

const supabaseUrl = "https://wxlcpgjglycnvdiceucf.supabase.co";
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind4bGNwZ2pnbHljbnZkaWNldWNmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ5NzQyNTcsImV4cCI6MjEwMDU1MDI1N30.Kpa2n2AV1vk375L055MexGENjgWXwHa8_p_bld6POK8";

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
