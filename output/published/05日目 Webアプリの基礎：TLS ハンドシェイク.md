---
date: 2026-12-05
---

## はじめに

この記事は、1人アドベントカレンダー「Webアプリの基礎」の5日目の記事です。12月1日から25日まで、Webアプリの基礎を1日1本ずつ書いていきます。

エンジニアも数年しているので、「言われたらわかるけど、説明できない内容」を整理していきたいと思います。

公開鍵暗号と証明書を使って、ブラウザとサーバーが安全な通信を始めるまでの流れが TLS ハンドシェイクです。
この記事では、ハンドシェイクで何が行われているのかを順番に追います。

## TLS のおさらい
TLS は、Web サイトとの通信を安全に行うためのプロトコルです。
主に次の3つを防いでいます。

- 盗聴
- なりすまし
- 改ざん

[昨日の記事](/articles/04%E6%97%A5%E7%9B%AE%20Web%E3%82%A2%E3%83%97%E3%83%AA%E3%81%AE%E5%9F%BA%E7%A4%8E%EF%BC%9A%E8%A8%BC%E6%98%8E%E6%9B%B8%E3%81%A8%E8%AA%8D%E8%A8%BC%E5%B1%80%28CA%29)と[一昨日の記事](/articles/03%E6%97%A5%E7%9B%AE%20Web%E3%82%A2%E3%83%97%E3%83%AA%E3%81%AE%E5%9F%BA%E7%A4%8E%EF%BC%9A%E5%85%AC%E9%96%8B%E9%8D%B5%E6%9A%97%E5%8F%B7%E3%81%A8%20SSL%EF%BC%8FTLS)では、通信の暗号化と、通信先のサーバーが安全であることを証明する証明書と認証局(CA)の話をしました。

今回は、TLS を使ってどのような手順で通信が始まっているのかを確認していきます。

## TLS の歴史
簡単に TLS の歴史を確認していきます。

TLS は、元々は SSL(Secure Sockets Layer) という名前のプロトコルでした。
しかし SSL には設計上の大きな問題があり、IETF が標準化するときに名前を TLS(Transport Layer Security) に変えて作り直しました。

TLS 1.0 は SSL 3.0 を少し直したものなので、プロトコルの中のバージョン番号は 3.1 です。
つまり「TLS 1.0 = SSL 3.1」と考えるとわかりやすいです。

今でも「SSL/TLS 証明書」のように SSL という呼び方が残っているのは、この名残です。

バージョンごとの主な変更は次のとおりです。

| バージョン | 年 | 主な変更 |
| --- | --- | --- |
| SSL 2.0 | 1995 | 最初に公開された版。設計に大きな問題があり、今は使用禁止(RFC 6176) |
| SSL 3.0 | 1996 | 2.0 を作り直した版。2014年の POODLE 攻撃で破られ、今は使用禁止(RFC 7568) |
| TLS 1.0 | 1999 | SSL 3.0 を元に IETF が標準化(RFC 2246) |
| TLS 1.1 | 2006 | CBC モードの初期化ベクトルの弱点を修正(RFC 4346) |
| TLS 1.2 | 2008 | ハッシュに SHA-256、暗号に AES-GCM などの認証付き暗号(AEAD) を使えるようにした(RFC 5246) |
| TLS 1.3 | 2018 | ハンドシェイクを 1-RTT にし、ServerHello より後を暗号化。前方秘匿性のない鍵交換を削除(RFC 8446、2026年に RFC 9846 で改訂) |

TLS 1.0 と 1.1 も 2021年に RFC 8996 で使用禁止になったので、今使ってよいのは TLS 1.2 と 1.3 だけです。
この記事では、今の主流である TLS 1.3 のハンドシェイクを見ていきます。

## 共通鍵暗号と公開鍵暗号
TLS は、共通鍵暗号と公開鍵暗号の2つを組み合わせて成り立っています。

| 項目 | 特徴 | メリット | デメリット |
| --- | --- | --- | --- |
| 共通鍵暗号 | 暗号化と復号に同じ鍵を使う(例: AES-GCM) | 処理が速く、大量のデータを暗号化できる | 同じ鍵を相手に安全に渡す方法がない |
| 公開鍵暗号 | 公開鍵と秘密鍵のペアを使う(例: ECDHE、RSA) | 初対面の相手とも安全に鍵を作れる。署名で本物の相手か確かめられる | 処理が遅く、大量のデータの暗号化には向かない |

公開鍵暗号で「安全に鍵を作る」「相手を確かめる」ことをして、作った鍵を使って共通鍵暗号で中身を速く暗号化します。
この「公開鍵暗号で鍵を作るところ」が、次に見るハンドシェイクです。

## TLS 1.3 ハンドシェイクの流れ

ブラウザとサーバーは、次の順番でメッセージをやりとりします。

#### ① ClientHello で暗号方式の候補と鍵の材料を送る
- ブラウザがサーバーに [ClientHello](https://tex2e.github.io/rfc-translater/html/rfc8446.html#4-1-2--Client-Hello) を送る
- 自分が使える暗号方式の候補を伝える
- 鍵交換用の公開情報(鍵の材料) も一緒に送る

#### ② ServerHello で暗号方式を決めて、同じ鍵を作る
- サーバーが [ServerHello](https://tex2e.github.io/rfc-translater/html/rfc8446.html#4-1-3--Server-Hello) を返す
- 候補の中から使う暗号方式を1つ選んで伝える
  - 例: zenn.dev のように `TLS_AES_256_GCM_SHA384` が選ばれた場合は、中身の暗号化に AES-256-GCM、鍵を作るときのハッシュに SHA-384 を使う
- サーバー側の鍵交換用の公開情報(鍵の材料) も送る
- 双方が同じ共有秘密から、ハンドシェイク用の鍵を作る
- ここより後のメッセージは、すべて暗号化される

#### ③ EncryptedExtensions で追加の設定を伝える
- サーバーが [EncryptedExtensions](https://tex2e.github.io/rfc-translater/html/rfc8446.html#4-3-1--Encrypted-Extensions) を送る
- 鍵交換以外の追加の設定を伝える

#### ④ Certificate / CertificateVerify でサーバーを確かめる
- サーバーが [Certificate](https://tex2e.github.io/rfc-translater/html/rfc8446.html#4-4-2--Certificate) で証明書チェーン(サーバー証明書と中間 CA 証明書) を送る
- ブラウザは、証明書が接続先のホスト名のものかを確かめる
- サーバーが [CertificateVerify](https://tex2e.github.io/rfc-translater/html/rfc8446.html#4-4-3--Certificate-Verify) で、秘密鍵を使った署名を送る
- ブラウザは、サーバーが証明書に対応する秘密鍵を持っていることを確かめる

#### ⑤ Finished でやりとりが書き換えられていないか確かめる
- 双方が [Finished](https://tex2e.github.io/rfc-translater/html/rfc8446.html#4-4-4--Finished) を送り、相手の Finished を検証する
- ここから先の HTTP リクエストやレスポンスは、アプリケーション用の鍵で暗号化する

ref: [RFC 8446 2節 日本語訳](https://tex2e.github.io/rfc-translater/html/rfc8446.html#2--Protocol-Overview)

![ブラウザとサーバー(zenn.dev)のシーケンス図。サーバーは CA が発行した証明書と秘密鍵を前もって持っている。①ブラウザが ClientHello で暗号方式の候補と鍵交換の材料を送る。②サーバーが ServerHello で選んだ暗号方式と鍵交換の材料を返す。両側が同じ鍵を作り、鍵そのものは送らない。ここからハンドシェイク用の鍵で暗号化され、サーバーが③EncryptedExtensions、④Certificate(証明書チェーン)と CertificateVerify(秘密鍵で署名)、⑤Finished を送り、ブラウザも⑤Finished を返す。ClientHello からサーバーの Finished までが1往復(1-RTT)。そのあとはアプリケーション用の鍵で暗号化して HTTP リクエストとレスポンスをやりとりする](/assets/advent-2026/web-app-basics-05-tls/handshake.png)

## TLS 1.2 との違い
TLS 1.3 は、TLS 1.2 から次の3つが変わりました。

- **往復の回数が減った**
  - TLS 1.2 は、HTTP を送れるまでに2往復かかる
  - TLS 1.3 は、ClientHello に最初から鍵の材料を入れて送るので、1往復で済む
- **暗号化が始まる位置が早くなった**
  - TLS 1.2 は、最後の Finished から暗号化される。証明書は平文で流れるので、途中で見ている人にもどのサイトの証明書かが見える
  - TLS 1.3 は、ServerHello の直後から暗号化される。証明書も暗号化されて届く
- **鍵交換の方式が絞られた**
  - TLS 1.2 では、サーバーの公開鍵で鍵を運ぶ RSA 鍵交換も使えた。サーバーの秘密鍵が漏れると、ためておいた過去の通信まで読めてしまう
  - TLS 1.3 では、毎回使い捨ての鍵を作る ECDHE などだけになった。秘密鍵が漏れても過去の通信は読めない(前方秘匿性)

![左が TLS 1.2、右が TLS 1.3 のハンドシェイク。TLS 1.2 は ClientHello、ServerHello、Certificate、ServerKeyExchange、ServerHelloDone までが1往復目、ClientKeyExchange、ChangeCipherSpec、Finished、ChangeCipherSpec、Finished が2往復目で、暗号化はブラウザの Finished から始まり、Certificate は平文で見える。HTTP リクエストを送れるのは2往復のあと。TLS 1.3 は ClientHello と ServerHello のあとすぐ暗号化が始まり、EncryptedExtensions、Certificate、CertificateVerify、Finished まで1往復で終わり、そのまま HTTP リクエストを送れる](/assets/advent-2026/web-app-basics-05-tls/tls12-vs-tls13.png)

ref: [IPA「TLS暗号設定ガイドライン」2.1.3 TLS1.3 の概要](https://www.ipa.go.jp/security/crypto/guideline/ssl_crypt_config.html)

## まとめ

- TLS は、公開鍵暗号で鍵を作って相手を確かめ、共通鍵暗号で中身を暗号化しています
- TLS 1.3 のハンドシェイクは、ClientHello からサーバーの Finished までの1往復で終わり、ServerHello より後は暗号化されます
- TLS 1.2 と比べると、往復が1回減り、証明書も暗号化され、前方秘匿性のない鍵交換がなくなりました

