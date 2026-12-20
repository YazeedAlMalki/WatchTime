import React from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { APP_NAME } from '@workspace/app-config';
import { useColors } from '@/hooks/useColors';
import colors from '@/constants/colors';
import { getLegalUrl, type LegalPath } from '@/lib/legal-links';

const LINKS: { path: LegalPath; label: string }[] = [
  { path: '/privacy', label: 'Privacy Policy' },
  { path: '/terms', label: 'Terms of Use' },
  { path: '/support', label: 'Support' },
];

async function openLegal(path: LegalPath) {
  const url = getLegalUrl(path);
  if (!url) {
    Alert.alert('Not available', 'This link is not configured in this build.');
    return;
  }
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Could not open the page', url);
  }
}

async function openExternal(url: string) {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Could not open the page', url);
  }
}

export default function AboutScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const body = { color: c.mutedForeground, fontSize: 14, lineHeight: 21, fontFamily: 'Inter_400Regular' } as const;
  const heading = { color: c.foreground, fontSize: 18, fontFamily: 'Inter_700Bold', marginTop: 24, marginBottom: 6 } as const;
  const linkStyle = { color: c.primary, fontFamily: 'Inter_600SemiBold' } as const;

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: 'About & legal', headerStyle: { backgroundColor: c.background }, headerTintColor: c.foreground }} />
      <ScrollView
        style={{ flex: 1, backgroundColor: c.background }}
        contentContainerStyle={{ padding: 16, paddingBottom: (Platform.OS === 'web' ? 34 : insets.bottom) + 40 }}
      >
        <Text style={{ color: c.foreground, fontSize: 22, fontFamily: 'Inter_700Bold' }}>{APP_NAME}</Text>

        <View style={{ marginTop: 12, gap: 8 }}>
          {LINKS.map((link) => (
            <Pressable
              key={link.path}
              testID={`legal-link-${link.path.slice(1)}`}
              accessibilityRole="link"
              onPress={() => openLegal(link.path)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderWidth: 1,
                borderColor: c.border,
                backgroundColor: c.card,
                borderRadius: colors.radius,
                paddingHorizontal: 14,
                paddingVertical: 14,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Text style={{ color: c.foreground, fontSize: 15, fontFamily: 'Inter_600SemiBold' }}>{link.label}</Text>
              <Feather name="external-link" size={16} color={c.mutedForeground} />
            </Pressable>
          ))}
        </View>

        <Text style={heading}>Credits</Text>
        <Text style={body}>
          TV data comes from{' '}
          <Text testID="credit-tvmaze" style={linkStyle} onPress={() => openExternal('https://www.tvmaze.com')}>
            TVmaze.com
          </Text>{' '}
          and is used under the{' '}
          <Text style={linkStyle} onPress={() => openExternal('https://creativecommons.org/licenses/by-sa/4.0/')}>
            CC BY-SA 4.0
          </Text>{' '}
          licence. We may shorten or reformat it.
        </Text>
        <Text style={[body, { marginTop: 10 }]}>
          Film summaries come from{' '}
          <Text testID="credit-wikipedia" style={linkStyle} onPress={() => openExternal('https://www.wikipedia.org')}>
            Wikipedia
          </Text>
          , text available under CC BY-SA 4.0. Age-classification labels are read from{' '}
          <Text style={linkStyle} onPress={() => openExternal('https://www.wikidata.org')}>
            Wikidata
          </Text>{' '}
          (CC0). Posters and images belong to their respective owners.
        </Text>
        <Text style={[body, { marginTop: 10 }]}>
          {APP_NAME} is not affiliated with or endorsed by TVmaze, Wikipedia, the Wikimedia Foundation or Wikidata.
        </Text>
      </ScrollView>
    </>
  );
}
