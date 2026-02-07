import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

const SettingsContext = createContext();

// Currency symbols and formatting
const currencyConfig = {
    USD: { symbol: '$', locale: 'en-US' },
    EUR: { symbol: '€', locale: 'de-DE' },
    GBP: { symbol: '£', locale: 'en-GB' },
    INR: { symbol: '₹', locale: 'en-IN' },
};

export const SettingsProvider = ({ children }) => {
    const [settings, setSettings] = useState({
        hotel_name: 'RevMax Hotels',
        currency: 'USD',
        timezone: 'America/New_York',
        ai_aggressiveness: 'balanced',
        price_floor: 80,
        price_ceiling: 500,
        auto_apply: false,
    });
    const [loading, setLoading] = useState(true);

    // Fetch settings from Supabase
    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const { data, error } = await supabase
                    .from('settings')
                    .select('*')
                    .eq('id', 1)
                    .single();

                if (!error && data) {
                    setSettings(data);
                }
            } catch (err) {
                console.error('Error loading settings:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchSettings();

        // Subscribe to real-time changes
        const channel = supabase
            .channel('settings-updates')
            .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'settings' }, (payload) => {
                setSettings(payload.new);
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    // Format price with current currency
    const formatPrice = (amount) => {
        const config = currencyConfig[settings.currency] || currencyConfig.USD;
        return new Intl.NumberFormat(config.locale, {
            style: 'currency',
            currency: settings.currency,
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
        }).format(amount);
    };

    // Get just the currency symbol
    const getCurrencySymbol = () => {
        return currencyConfig[settings.currency]?.symbol || '$';
    };

    // Update settings in Supabase
    const updateSettings = async (newSettings) => {
        try {
            const { error } = await supabase
                .from('settings')
                .update({ ...newSettings, updated_at: new Date().toISOString() })
                .eq('id', 1);

            if (!error) {
                setSettings(prev => ({ ...prev, ...newSettings }));
                return true;
            }
            return false;
        } catch (err) {
            console.error('Error updating settings:', err);
            return false;
        }
    };

    return (
        <SettingsContext.Provider value={{
            settings,
            loading,
            formatPrice,
            getCurrencySymbol,
            updateSettings,
        }}>
            {children}
        </SettingsContext.Provider>
    );
};

export const useSettings = () => {
    const context = useContext(SettingsContext);
    if (!context) {
        throw new Error('useSettings must be used within a SettingsProvider');
    }
    return context;
};

export default SettingsContext;
