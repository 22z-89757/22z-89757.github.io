---
title: 算法训练day8 -- 字符串part02
date: 2026-07-09 22:00:00
tags: 
    - C#
    - 算法
categories: 
    - 日常算法训练记录
---

# day8 -- 字符串part02

### 151.翻转字符串里的单词

- 力扣题目链接：[151. 反转字符串中的单词 - 力扣（LeetCode）](https://leetcode.cn/problems/reverse-words-in-a-string/description/)
- 文章讲解：[151.翻转字符串里的单词 | 双指针 | 字符串反转 | 单词翻转 | 代码随想录](https://programmercarl.com/0151.%E7%BF%BB%E8%BD%AC%E5%AD%97%E7%AC%A6%E4%B8%B2%E9%87%8C%E7%9A%84%E5%8D%95%E8%AF%8D.html#%E7%AE%97%E6%B3%95%E5%85%AC%E5%BC%80%E8%AF%BE)
- 视频讲解：[字符串复杂操作拿捏了！ | LeetCode:151.翻转字符串里的单词_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1uT41177fX/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)

---

用库方法的一行写法...

```csharp
public class Solution {
    public string ReverseWords(string s) {
        return string.Join(' ', s.Trim().Split(' ',StringSplitOptions.RemoveEmptyEntries).Reverse());
    }
}
```

我的想法：

通过记录每个单词的始末下标，实现同样功能

```csharp
public class Solution {
    public string ReverseWords(string s) {
        List<int> record = new List<int>();
        int n = s.Length;
        int i = 0;
        // 跳过前导空格
        while (i < n && s[i] == ' ') i++;
        while (i < n) {
            // 单词起始
            int start = i;
            while (i < n && s[i] != ' ') i++;
            int end = i - 1;
            record.Add(start);
            record.Add(end);
            // 跳过中间空格
            while (i < n && s[i] == ' ') i++;
        }

        // 现在 record 中存储：[start1, end1, start2, end2, ...]
        // 反转单词顺序：将每两个一组（起始和结束）逆序遍历
        char[] ans = new char[n];
        int pos = 0;
        for (int j = record.Count - 2; j >= 0; j -= 2) {
            int start = record[j];
            int end = record[j + 1];
            for (int k = start; k <= end; k++) {
                ans[pos++] = s[k];
            }
            // 如果不是最后一个单词，添加空格
            if (j > 0) {
                ans[pos++] = ' ';
            }
        }
        // 结果可能比原始字符串短（去掉了多余空格），所以需要截取
        return new string(ans, 0, pos);
    }
}
```

### 卡码网：55.右旋转字符串

- 题目链接：[55. 右旋字符串（第八期模拟笔试）](https://kamacoder.com/problempage.php?pid=1065)
- 文章讲解：[右旋字符串 | 整体反转 | 局部反转 | 代码随想录](https://programmercarl.com/kamacoder/0055.%E5%8F%B3%E6%97%8B%E5%AD%97%E7%AC%A6%E4%B8%B2.html#%E6%80%9D%E8%B7%AF)

---

思路是：先将整体都逆序翻转，再将部分翻转（上一题也可以这么做）

`//TODO`

### 28.实现strStr()

- 推荐的KMP算法动画演示：[最浅显易懂的 KMP 算法讲解_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1AY4y157yL/?spm_id_from=333.337.search-card.all.click&vd_source=ca596f9fc776c09f7a5700d64ca5c162)（平台：bilibili，作者：Ross-Ning）

- 力扣题目链接：[28. 找出字符串中第一个匹配项的下标 - 力扣（LeetCode）](https://leetcode.cn/problems/find-the-index-of-the-first-occurrence-in-a-string/description/)
- 文章讲解：[28. 实现 strStr() | KMP | 前缀表 | 字符串匹配 | 代码随想录](https://programmercarl.com/0028.%E5%AE%9E%E7%8E%B0strStr.html#%E7%AE%97%E6%B3%95%E5%85%AC%E5%BC%80%E8%AF%BE)
- 视频讲解：

  - [帮你把KMP算法学个通透！（理论篇）_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1PD4y1o7nd/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)

  - [帮你把KMP算法学个通透！（求next数组代码篇）_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1M5411j7Xx/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)

---

`//TODO`

### 459.重复的子字符串

- 力扣题目链接：[459. 重复的子字符串 - 力扣（LeetCode）](https://leetcode.cn/problems/repeated-substring-pattern/description/)
- 文章讲解：[459.重复的子字符串 | KMP算法 | 重复子串 | 最长相同前后缀 | 代码随想录](https://programmercarl.com/0459.%E9%87%8D%E5%A4%8D%E7%9A%84%E5%AD%90%E5%AD%97%E7%AC%A6%E4%B8%B2.html#%E7%AE%97%E6%B3%95%E5%85%AC%E5%BC%80%E8%AF%BE)
- 视频链接：[字符串这么玩，可有点难度！ | LeetCode：459.重复的子字符串_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1cg41127fw/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)

---

`//TODO`

### 字符串总结：[字符串：总结篇 | 双指针法 | KMP | 前缀表 | 代码随想录](https://programmercarl.com/%E5%AD%97%E7%AC%A6%E4%B8%B2%E6%80%BB%E7%BB%93.html)

### 双指针总结：[双指针总结篇 | 双指针法 | 快慢指针 | 代码随想录](https://programmercarl.com/%E5%8F%8C%E6%8C%87%E9%92%88%E6%80%BB%E7%BB%93.html)
