// src/admin/UsersTab.jsx
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator, Image, Keyboard, KeyboardAvoidingView, Modal, Pressable,
  Text, TextInput, useWindowDimensions, View,
} from 'react-native';
import {
  AlertCircle, Ban, ChevronDown, Eye, EyeOff, Receipt, RefreshCw, Search,
  ShieldCheck, ShieldOff, Trash2, UserPlus, Users, X,
} from 'lucide-react-native';
import API, { getErrorMessage } from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import Pulse from '@/components/Pulse';
import ConfirmModal from './ConfirmModal';
import { CreatedUserModal } from './ShareModals';
import UserOrdersModal from './UserOrdersModal';
import styles from './UsersTab.styles';

const EMPTY_FORM = { username: '', password: '', mobileNumber: '', email: '', role: 'user' };
const PLAIN = { autoCapitalize: 'none', autoCorrect: false, autoComplete: 'off', importantForAutofill: 'no', textContentType: 'none' };

const Field = ({ title, secure, style, ...props }) => {
  const [show, setShow] = useState(false);
  const Icon = show ? EyeOff : Eye;
  return (
    <View style={style}>
      {!!title && <Text style={styles.label}>{title}</Text>}
      <View style={styles.inputWrap}>
        <TextInput {...PLAIN} {...props} secureTextEntry={secure && !show} placeholderTextColor="#9CA3AF" style={styles.input} />
        {secure && (
          <Pressable onPress={() => setShow(s => !s)} hitSlop={10} accessibilityLabel="Show or hide password">
            <Icon size={17} color="#6B7280" />
          </Pressable>
        )}
      </View>
    </View>
  );
};

const Action = ({ Icon, text, danger, busy, onPress }) => {
  const color = danger ? '#DC2626' : '#374151';
  return (
    <Pressable
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      style={({ pressed }) => [styles.action, danger && styles.actionDanger, (pressed || busy) && styles.pressed]}
    >
      {busy ? <ActivityIndicator size="small" color="#2563EB" /> : <Icon size={14} color={color} />}
      <Text style={[styles.actionText, { color }]}>{text}</Text>
    </Pressable>
  );
};

const ErrorLine = ({ text }) => (
  <View style={styles.errorBox} accessibilityRole="alert">
    <AlertCircle size={15} color="#DC2626" />
    <Text style={styles.errorText}>{text}</Text>
  </View>
);

export default function UsersTab({ showToast, onStatsChange }) {
  const wide = useWindowDimensions().width >= 700;
  const { user: me } = useAuth();
  const [lists, setLists] = useState({ users: [], admins: [] });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [view, setView] = useState('users');
  const [busy, setBusy] = useState({});
  const [menuId, setMenuId] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [reset, setReset] = useState(null); // { id, password, error, saving }
  const [ordersUser, setOrdersUser] = useState(null);
  const [created, setCreated] = useState(null);
  const [form, setForm] = useState(null); // null while closed
  const [formError, setFormError] = useState('');
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState('');
  const [found, setFound] = useState({ users: [], total: 0 });
  const [searching, setSearching] = useState(false);
  const [visible, setVisible] = useState(25);
  const isSearch = !!query.trim();

  const fetchAll = useCallback(async () => {
    try {
      const [u, a] = await Promise.all(
        ['users', 'admins'].map(k => API.get(`/api/v1/users/admin/${k}`, { params: { limit: 500 } })),
      );
      setLists({ users: u.data.data || [], admins: a.data.data || [] });
      setLoadError(false);
    } catch {
      setLoadError(true);
      showToast('Failed to fetch users', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { fetchAll(); }, [fetchAll]);
  useEffect(() => { setVisible(25); }, [view, query]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSearching(false);
      return undefined;
    }
    let stale = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await API.get('/api/v1/admin/usersearch', {
          params: { query: trimmed, role: view === 'users' ? 'user' : 'admin', limit: 30 },
        });
        if (stale) return;
        setFound({ users: res.data.data.users || [], total: res.data.data.pagination?.total ?? 0 });
      } catch {
        if (stale) return;
        showToast('Search failed', 'error');
        setFound({ users: [], total: 0 });
      }
      setSearching(false);
    }, 400);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [query, view, showToast]);

  const patchUser = (id, patch) => {
    const apply = arr => arr.map(u => (u._id === id ? { ...u, ...patch } : u));
    setLists(l => ({ users: apply(l.users), admins: apply(l.admins) }));
    setFound(f => ({ ...f, users: apply(f.users) }));
  };
  const without = id => arr => arr.filter(u => u._id !== id);

  const toggleBlock = async user => {
    setBusy(b => ({ ...b, block: user._id }));
    try {
      const res = await API.patch(`/api/v1/users/admin/users/${user._id}/block`);
      const { isBlocked } = res.data.data;
      patchUser(user._id, { isBlocked });
      onStatsChange?.();
      showToast(`User ${isBlocked ? 'blocked' : 'unblocked'}`, 'success');
    } catch {
      showToast('Failed to update user', 'error');
    } finally {
      setBusy(b => ({ ...b, block: null }));
    }
  };

  const toggleAdmin = async user => {
    setBusy(b => ({ ...b, role: user._id }));
    try {
      const res = await API.patch(`/api/v1/users/admin/toggle/${user._id}`);
      const { role } = res.data.data;
      const next = { ...user, role };
      const drop = without(user._id);
      setLists(l => ({
        users: role === 'admin' ? drop(l.users) : [next, ...drop(l.users)],
        admins: role === 'admin' ? [next, ...drop(l.admins)] : drop(l.admins),
      }));
      setFound(f => ({ ...f, users: f.users.map(u => (u._id === user._id ? next : u)) }));
      showToast(`User ${role === 'admin' ? 'promoted to admin' : 'demoted to user'}`, 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update role'), 'error');
    } finally {
      setBusy(b => ({ ...b, role: null }));
    }
  };

  const deleteUser = async id => {
    try {
      await API.delete(`/api/v1/users/admin/users/${id}`);
      const drop = without(id);
      setLists(l => ({ users: drop(l.users), admins: drop(l.admins) }));
      setFound(f => ({ ...f, users: drop(f.users) }));
      onStatsChange?.();
      showToast('User deleted', 'success');
    } catch {
      showToast('Failed to delete user', 'error');
    } finally {
      setConfirm(null);
    }
  };

  const resetPassword = async () => {
    if (reset.saving) return;
    if (reset.password.length < 6) {
      setReset(r => ({ ...r, error: 'Password must be at least 6 characters' }));
      return;
    }
    setReset(r => ({ ...r, saving: true, error: '' }));
    try {
      await API.patch(`/api/v1/users/admin/users/${reset.id}/reset-password`, { newPassword: reset.password });
      showToast('Password reset successfully', 'success');
      setReset(null);
    } catch (err) {
      setReset(r => ({ ...r, saving: false, error: getErrorMessage(err, 'Failed to reset password') }));
    }
  };

  const createUser = async () => {
    const username = form.username.trim().toLowerCase();
    const email = form.email.trim().toLowerCase();
    const { password, mobileNumber, role } = form;
    const problem =
      !username || !password || !mobileNumber ? 'Username, password and mobile number are required'
      : !/^\d{10}$/.test(mobileNumber) ? 'Enter a valid 10-digit mobile number'
      : password.length < 6 ? 'Password must be at least 6 characters'
      : email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'Enter a valid email address'
      : '';
    setFormError(problem);
    if (problem) return;

    Keyboard.dismiss();
    setCreating(true);
    try {
      const res = await API.post('/api/v1/users/admin/create-user', {
        username, password, mobileNumber, role, ...(email && { email }),
      });
      const user = res.data.data;
      const key = user.role === 'admin' ? 'admins' : 'users';
      setLists(l => ({ ...l, [key]: [user, ...l[key]] }));
      onStatsChange?.();
      setQuery('');
      setForm(null);
      setView(key);
      setCreated({ user, plainPassword: password });
    } catch (err) {
      setFormError(getErrorMessage(err, 'Failed to create user'));
    } finally {
      setCreating(false);
    }
  };

  const skeletons = [1, 2, 3, 4].map(i => <Pulse key={i} style={{ height: 66, borderRadius: 14 }} />);
  if (loading) return <View style={styles.stack}>{skeletons}</View>;

  if (loadError && !lists.users.length && !lists.admins.length) {
    return (
      <View style={styles.errorBox} accessibilityRole="alert">
        <AlertCircle size={18} color="#DC2626" />
        <Text style={styles.errorText}>Could not load users.</Text>
        <Pressable hitSlop={14} accessibilityRole="button" onPress={() => { setLoading(true); fetchAll(); }}>
          <Text style={styles.retry}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  const shown = isSearch ? found.users : lists[view];
  const field = key => ({ value: form[key], onChangeText: v => setForm(f => ({ ...f, [key]: v })) });
  const half = wide ? styles.half : styles.full;
  const closeReset = () => { if (!reset?.saving) setReset(null); };
  // Close the row menu, then run the chosen action
  const pick = fn => () => { setMenuId(null); fn(); };

  return (
    <View style={styles.stack}>
      <View style={styles.toolbar}>
        <View style={styles.segTrack} accessibilityRole="tablist">
          {['users', 'admins'].map(key => (
            <Pressable
              key={key}
              onPress={() => setView(key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: view === key }}
              style={[styles.seg, view === key && styles.segActive]}
            >
              <Text style={[styles.segText, view === key && styles.segTextActive]} numberOfLines={1}>
                {key === 'users' ? 'Users' : 'Admins'} ({lists[key].length})
              </Text>
            </Pressable>
          ))}
        </View>
        <Pressable
          onPress={() => { setForm(form ? null : EMPTY_FORM); setFormError(''); }}
          accessibilityRole="button"
          style={[styles.addBtn, form && styles.addBtnCancel]}
        >
          {form ? <X size={15} color="#374151" /> : <UserPlus size={15} color="#FFFFFF" />}
          <Text style={[styles.addText, form && styles.addTextCancel]}>{form ? 'Cancel' : 'Add'}</Text>
        </Pressable>
      </View>

      <View style={styles.inputWrap}>
        {searching ? <ActivityIndicator size="small" color="#2563EB" /> : <Search size={16} color="#9CA3AF" />}
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search name, email or mobile"
          placeholderTextColor="#9CA3AF"
          autoCapitalize="none"
          style={styles.input}
        />
        {isSearch && (
          <Pressable onPress={() => setQuery('')} hitSlop={14} accessibilityLabel="Clear search">
            <X size={16} color="#9CA3AF" />
          </Pressable>
        )}
      </View>
      {isSearch && !searching && (
        <Text style={styles.muted}>{found.total} match{found.total === 1 ? '' : 'es'} found</Text>
      )}

      {form && (
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>New user (no OTP needed)</Text>
          {!!formError && <ErrorLine text={formError} />}
          <View style={styles.wrapRow}>
            <Field style={half} title="Username *" placeholder="e.g. john_doe" {...field('username')} />
            <Field
              style={half}
              title={`Mobile number * (${form.mobileNumber.length}/10)`}
              placeholder="10-digit number"
              keyboardType="phone-pad"
              maxLength={10}
              value={form.mobileNumber}
              onChangeText={v => setForm(f => ({ ...f, mobileNumber: v.replace(/\D/g, '') }))}
            />
            <Field style={half} title="Password *" placeholder="Min. 6 characters" secure {...field('password')} />
            <Field style={half} title="Email (optional)" placeholder="user@email.com" keyboardType="email-address" {...field('email')} />
          </View>
          <View style={styles.wrapRow}>
            {['user', 'admin'].map(role => (
              <Pressable
                key={role}
                onPress={() => setForm(f => ({ ...f, role }))}
                accessibilityRole="radio"
                accessibilityState={{ selected: form.role === role }}
                style={[styles.roleBtn, form.role === role && styles.roleActive]}
              >
                <Text style={[styles.actionText, form.role === role && styles.segTextActive]}>
                  {role === 'admin' ? 'Admin' : 'User'}
                </Text>
              </Pressable>
            ))}
          </View>
          <Pressable onPress={createUser} disabled={creating} style={[styles.primaryBtn, creating && styles.pressed]}>
            {creating ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Text style={styles.addText}>Create user</Text>}
          </Pressable>
        </View>
      )}

      {isSearch && searching ? (
        <View style={styles.stack}>{skeletons.slice(0, 2)}</View>
      ) : !shown.length ? (
        <View style={styles.empty}>
          <Users size={26} color="#9CA3AF" />
          <Text style={styles.muted}>{isSearch ? 'No matches for your search' : `No ${view} yet`}</Text>
        </View>
      ) : (
        <View style={[styles.stack, wide && styles.grid]}>
          {shown.slice(0, visible).map(user => {
            const open = menuId === user._id;
            const isAdmin = user.role === 'admin';
            return (
              <View key={user._id} style={[styles.card, wide && styles.half]}>
                <Pressable
                  onPress={() => setMenuId(open ? null : user._id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Actions for ${user.username}`}
                  accessibilityState={{ expanded: open }}
                  style={({ pressed }) => [styles.cardTop, pressed && styles.pressed]}
                >
                  {user.avatar ? (
                    <Image source={{ uri: user.avatar }} style={styles.avatar} />
                  ) : (
                    <View style={styles.avatar}><Users size={17} color="#2563EB" /></View>
                  )}
                  <View style={styles.flex1}>
                    <View style={styles.nameRow}>
                      <Text style={styles.name} numberOfLines={1}>{user.username}</Text>
                      {isAdmin && <ShieldCheck size={13} color="#2563EB" />}
                      {user.isBlocked && <Text style={styles.blocked}>Blocked</Text>}
                    </View>
                    <Text style={styles.sub} numberOfLines={1}>{user.mobileNumber} · {user.email || 'No email'}</Text>
                    <Text style={styles.joined}>Joined {new Date(user.createdAt).toLocaleDateString('en-IN')}</Text>
                  </View>
                  <ChevronDown size={16} color="#9CA3AF" style={open && { transform: [{ rotate: '180deg' }] }} />
                </Pressable>

                {(open || busy.block === user._id || busy.role === user._id) && (
                  <View style={styles.actions}>
                    <Action Icon={Receipt} text="Orders" onPress={pick(() => setOrdersUser(user))} />
                    <Action Icon={Ban} text={user.isBlocked ? 'Unblock' : 'Block'} busy={busy.block === user._id} onPress={pick(() => toggleBlock(user))} />
                    {user._id !== me?._id && (
                      <Action
                        Icon={isAdmin ? ShieldOff : ShieldCheck}
                        text={isAdmin ? 'Revoke admin' : 'Make admin'}
                        busy={busy.role === user._id}
                        onPress={pick(() => setConfirm({
                          message: isAdmin ? `Remove admin access from ${user.username}?` : `Give ${user.username} full admin access?`,
                          label: isAdmin ? 'Revoke' : 'Make admin',
                          run: () => { setConfirm(null); toggleAdmin(user); },
                        }))}
                      />
                    )}
                    <Action Icon={RefreshCw} text="Password" onPress={pick(() => setReset({ id: user._id, password: '', error: '' }))} />
                    <Action
                      Icon={Trash2}
                      text="Delete"
                      danger
                      onPress={pick(() => setConfirm({ message: 'Delete this user permanently?', label: 'Delete', run: () => deleteUser(user._id) }))}
                    />
                  </View>
                )}
              </View>
            );
          })}
          {shown.length > visible && (
            <Pressable onPress={() => setVisible(v => v + 25)} style={styles.moreBtn} accessibilityRole="button">
              <Text style={styles.retryBlue}>Show more ({shown.length - visible} remaining)</Text>
            </Pressable>
          )}
        </View>
      )}

      <Modal visible={!!reset} transparent animationType="fade" statusBarTranslucent onRequestClose={closeReset}>
        <KeyboardAvoidingView behavior="padding" style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.formTitle}>Reset password</Text>
            <Field
              secure
              placeholder="New password"
              value={reset?.password ?? ''}
              onChangeText={password => setReset(r => ({ ...r, password }))}
            />
            {!!reset?.error && <ErrorLine text={reset.error} />}
            <View style={styles.wrapRow}>
              <Pressable onPress={closeReset} disabled={reset?.saving} style={styles.roleBtn}>
                <Text style={styles.actionText}>Cancel</Text>
              </Pressable>
              <Pressable onPress={resetPassword} disabled={reset?.saving} style={[styles.primaryBtn, styles.flex1]}>
                {reset?.saving ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Text style={styles.addText}>Reset</Text>}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {confirm && (
        <ConfirmModal message={confirm.message} confirmLabel={confirm.label} onConfirm={confirm.run} onCancel={() => setConfirm(null)} />
      )}
      {ordersUser && <UserOrdersModal user={ordersUser} onClose={() => setOrdersUser(null)} />}
      <CreatedUserModal
        visible={!!created}
        user={created?.user}
        plainPassword={created?.plainPassword}
        onClose={() => { setCreated(null); showToast('User created successfully', 'success'); }}
      />
    </View>
  );
}