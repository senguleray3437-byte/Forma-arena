#!/usr/bin/env python3
"""`cap add android` sonrasi: AdMob uygulama kimligi ve dikey ekran kilidi."""
import pathlib
# GOOGLE ORNEK UYGULAMA KIMLIGI. Yayindan once AdMob panelindeki kendi kimliginle degistir.
APP_ID = "ca-app-pub-3940256099942544~3347511713"
main = pathlib.Path(__file__).resolve().parent / "android/app/src/main"
man = main / "AndroidManifest.xml"; s = man.read_text()
if "gms.ads.APPLICATION_ID" not in s:
    meta = '\n        <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="@string/admob_app_id" />\n'
    s = s.replace("</application>", meta + "    </application>", 1)
    s = s.replace("<activity", '<activity\n            android:screenOrientation="portrait"', 1)
    man.write_text(s)
st = main / "res/values/strings.xml"; x = st.read_text()
if "admob_app_id" not in x:
    st.write_text(x.replace("</resources>", f'    <string name="admob_app_id">{APP_ID}</string>\n</resources>'))
assert "APPLICATION_ID" in man.read_text() and APP_ID in st.read_text()
print("OK android yamasi")
