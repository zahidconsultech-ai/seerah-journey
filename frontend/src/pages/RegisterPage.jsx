import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { UserPlus, Loader2, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import IslamicAvatar from '../components/IslamicAvatar';

const RegisterPage = () => {
  const { t, i18n } = useTranslation();
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    username: '',
    phoneNumber: '',
    password: '',
    ageGroup: '13-15',
    city: '',
    schoolOrMadrasa: '',
    preferredLanguage: i18n.language === 'ur' ? 'ur' : 'en',
    avatar: 'boy',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const updateField = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 sm:py-12">
      <div className="rounded-3xl bg-white dark:bg-slate-dark gold-border-card p-6 sm:p-8 shadow-islamic">
        <div className="text-center mb-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-emerald-deep dark:text-gold-light">
            {t('auth.registerTitle')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t('auth.registerSubtitle')}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Strict Avatar Selector: ONLY Boy & Girl Islamic SVG Avatars */}
          <div>
            <label className="block text-sm font-bold mb-2.5 text-center">
              {t('auth.chooseAvatar')}
            </label>
            <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
              {[
                { id: 'boy', label: t('auth.boyAvatar') },
                { id: 'girl', label: t('auth.girlAvatar') },
              ].map((item) => {
                const selected = form.avatar === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => updateField('avatar', item.id)}
                    className={`relative flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition ${
                      selected
                        ? 'border-gold-royal bg-emerald-soft dark:bg-emerald-deep/30 shadow-gold'
                        : 'border-ivory-border dark:border-slate-700 hover:border-emerald-deep/40'
                    }`}
                  >
                    {selected && (
                      <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-emerald-deep text-gold-royal flex items-center justify-center">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                    <IslamicAvatar type={item.id} size={72} />
                    <span className="text-sm font-bold text-emerald-deep dark:text-gold-light">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-1">{t('auth.fullName')} *</label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => updateField('fullName', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-border dark:border-slate-700 bg-ivory-warm dark:bg-slate-darker focus:outline-none focus:ring-2 focus:ring-emerald-deep"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1">{t('auth.username')} *</label>
              <input
                type="text"
                required
                value={form.username}
                onChange={(e) => updateField('username', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-border dark:border-slate-700 bg-ivory-warm dark:bg-slate-darker focus:outline-none focus:ring-2 focus:ring-emerald-deep"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1">{t('auth.phoneNumber')} *</label>
              <input
                type="tel"
                required
                value={form.phoneNumber}
                onChange={(e) => updateField('phoneNumber', e.target.value)}
                placeholder="03001234567"
                className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-border dark:border-slate-700 bg-ivory-warm dark:bg-slate-darker focus:outline-none focus:ring-2 focus:ring-emerald-deep"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1">{t('auth.password')} *</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => updateField('password', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-border dark:border-slate-700 bg-ivory-warm dark:bg-slate-darker focus:outline-none focus:ring-2 focus:ring-emerald-deep"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1">{t('auth.ageGroup')} *</label>
              <select
                value={form.ageGroup}
                onChange={(e) => updateField('ageGroup', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-border dark:border-slate-700 bg-ivory-warm dark:bg-slate-darker focus:outline-none focus:ring-2 focus:ring-emerald-deep"
              >
                <option value="10-12">10–12 Years</option>
                <option value="13-15">13–15 Years</option>
                <option value="16-18">16–18 Years</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1">{t('auth.city')} *</label>
              <input
                type="text"
                required
                value={form.city}
                onChange={(e) => updateField('city', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-border dark:border-slate-700 bg-ivory-warm dark:bg-slate-darker focus:outline-none focus:ring-2 focus:ring-emerald-deep"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1">
                {t('auth.schoolOrMadrasa')}
              </label>
              <input
                type="text"
                value={form.schoolOrMadrasa}
                onChange={(e) => updateField('schoolOrMadrasa', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-border dark:border-slate-700 bg-ivory-warm dark:bg-slate-darker focus:outline-none focus:ring-2 focus:ring-emerald-deep"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1">{t('auth.preferredLang')}</label>
              <select
                value={form.preferredLanguage}
                onChange={(e) => updateField('preferredLanguage', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-border dark:border-slate-700 bg-ivory-warm dark:bg-slate-darker focus:outline-none focus:ring-2 focus:ring-emerald-deep"
              >
                <option value="en">English</option>
                <option value="ur">اردو (Urdu)</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-emerald-deep hover:bg-emerald-rich text-white font-bold shadow transition disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <UserPlus className="w-4 h-4" />
            )}
            <span>{t('auth.submitRegister')}</span>
          </button>
        </form>

        <p className="text-center text-sm text-slate-600 dark:text-slate-400 mt-5">
          {t('auth.haveAccount')}{' '}
          <Link to="/login" className="text-emerald-deep dark:text-gold-light font-bold hover:underline">
            {t('nav.login')}
          </Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
